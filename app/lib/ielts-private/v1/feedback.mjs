// Descriptive measurements only. None of these is an IELTS criterion mark.
export function audioStats(samples, rate = 16000) {
  const window = Math.round(rate * .03);
  const rms = [];
  for (let i = 0; i + window <= samples.length; i += window) {
    let sum = 0;
    for (let j = i; j < i + window; j++) sum += samples[j] * samples[j];
    rms.push(Math.sqrt(sum / window));
  }
  const peak = Math.max(0, ...rms);
  const gate = Math.max(.004, peak * .075);
  const first = rms.findIndex(v => v >= gate);
  const last = rms.findLastIndex(v => v >= gate);
  if (first < 0 || last - first < 29) return null;
  let voicedWindows = 0, pauses = 0, quiet = 0;
  for (let i = first; i <= last; i++) {
    if (rms[i] < gate) quiet++;
    else {
      voicedWindows++;
      if (quiet >= 34) pauses++;
      quiet = 0;
    }
  }
  if (voicedWindows < 12) return null;
  return { seconds: (last - first + 1) * window / rate, pauses };
}

const words = s => s.normalize('NFKC').toLowerCase().replaceAll('’', "'").match(/[a-z]+(?:'[a-z]+)*/g) || [];
export function transcriptFeedback(raw, stats) {
  const text = raw.trim();
  const tokens = words(text);
  if (!stats || tokens.length < 5 || new Set(tokens).size < 4) return null;
  // No pace for tiny clips. STT misses words and a sound-floor is not speech detection.
  return { text, pauses: stats.pauses, seconds: stats.seconds,
    pace: stats.seconds >= 5 ? Math.round(tokens.length * 60 / stats.seconds) : null };
}

export function grammarSample(text) {
  return (text.match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim())
    .find(s => s.length <= 220 && words(s).length >= 5 && words(s).length <= 36) || '';
}

// Don't present very different model output as a faithful correction.
export function grammarSuggestion(source, suggestion) {
  const rewritten = suggestion.trim().replace(/^['"]|['"]$/g, '');
  const a = words(source), b = words(rewritten);
  if (!a.length || !b.length || rewritten.length > 240) return null;
  const dist = Array.from({length: a.length + 1}, (_,i) => Array.from({length: b.length + 1}, (_,j) => i ? j ? 0 : i : j));
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) {
    dist[i][j]=Math.min(dist[i-1][j]+1,dist[i][j-1]+1,dist[i-1][j-1]+Number(a[i-1]!==b[j-1]));
  }
  const edits = dist[a.length][b.length];
  if (!edits || edits > Math.max(1, Math.floor(a.length * .24))) return null;
  const nums = s => s.match(/\d[\d.,]*/g) || [];
  if (nums(source).join('|') !== nums(rewritten).join('|')) return null;
  // Negation can reverse meaning; prefer to show no suggestion.
  const negative = s => /\b(?:not|never|no)\b|n't\b/i.test(s);
  if (negative(source) !== negative(rewritten)) return null;
  return { source, rewritten };
}
