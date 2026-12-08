// Approximate pronunciation scoring from what the recogniser heard. Shared by the browser (display) and the server (score).
export const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
function lev(a, b) {
  const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
// Best match among all words in all alternatives. Exact = 100, otherwise at most 90 and based on letter distance.
export function scoreHeard(target, alts) {
  const t = norm(target); if (!t) return { score: 0, heard: '' };
  let best = { score: 0, heard: '' };
  for (const alt of (alts || []).slice(0, 5)) {
    const words = String(alt || '').toLowerCase().split(/\s+/).map(norm).filter(Boolean);
    const cands = words.length > 1 ? [...words, words.join('')] : words;
    for (const w of cands) {
      const sc = w === t ? 100 : Math.max(0, Math.round((1 - lev(t, w) / Math.max(t.length, w.length)) * 90));
      if (sc > best.score || (sc === best.score && !best.heard)) best = { score: sc, heard: w };
    }
  }
  return best;
}
// Which letters of the target were also in the heard word (longest common subsequence). Used to colour letters.
export function letterMarks(target, heard) {
  const t = norm(target), h = norm(heard);
  const dp = Array.from({ length: t.length + 1 }, () => Array(h.length + 1).fill(0));
  for (let i = 1; i <= t.length; i++) for (let j = 1; j <= h.length; j++) dp[i][j] = t[i - 1] === h[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const ok = Array(t.length).fill(false); let i = t.length, j = h.length;
  while (i > 0 && j > 0) { if (t[i - 1] === h[j - 1]) { ok[i - 1] = true; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
  return t.split('').map((c, k) => ({ c, ok: ok[k] }));
}
