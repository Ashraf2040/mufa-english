// Original quick-check questions. Built from the content data so the server and the browser
// produce the exact same questions and answer positions (the server re-scores; scores are never trusted from the browser).
import { SOUNDS, soundName } from './phonics44';
import { PATTERNS, VOWEL_CHECK } from './wordPatterns';
import { allRules } from './grammar/index';
const fixed = (seed, rows) => rows.map((r, i) => { const right = r[1][r[2]]; return build(seed + i, r[0], right, r[1].filter((_, j) => j !== r[2])); });

function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pick(rng, arr) { return arr[rng() % arr.length]; }
function seeded(seed) { let s = hash(seed) || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0; s ^= s >>> 13; return s >>> 0; }; }
function build(seed, q, right, wrongs) {
  const rng = seeded(seed);
  const opts = [right, ...wrongs];
  for (let i = opts.length - 1; i > 0; i--) { const j = rng() % (i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return { q, options: opts, answer: opts.indexOf(right) };
}
const SIB = { p: 'b', b: 'p', t: 'd', d: 't', k: 'g', g: 'k', f: 'v', v: 'f', 'θ': 'ð', 'ð': 'θ', s: 'z', z: 's', 'ʃ': 'ʒ', 'ʒ': 'ʃ', 'tʃ': 'dʒ', 'dʒ': 'tʃ' };

export function phonicsQuiz(sym) {
  const s = SOUNDS.find((x) => x.sym === sym);
  if (!s) return null;
  const rng = seeded('ph' + sym);
  const others = SOUNDS.filter((x) => x.sym !== sym && x.sym !== SIB[sym] && x.group === s.group);
  const pool = others.length >= 3 ? others : SOUNDS.filter((x) => x.sym !== sym && x.sym !== SIB[sym]);
  const three = (get) => { const used = new Set(); const out = []; let guard = 0; while (out.length < 3 && guard++ < 200) { const o = pool[rng() % pool.length]; const v = get(o); if (!used.has(v) && v !== get(s)) { used.add(v); out.push(v); } } return out; };
  const qs = [];
  if (s.group === 'cons') qs.push(build('a' + sym, `Is /${sym}/ a voiced or a voiceless sound?`, s.voiced ? 'Voiced (throat vibrates)' : 'Voiceless (no vibration)', [s.voiced ? 'Voiceless (no vibration)' : 'Voiced (throat vibrates)']));
  else { const GN = { short: 'A short vowel', long: 'A long vowel', diph: 'A diphthong (a glide between two vowel sounds)' }; qs.push(build('a' + sym, `What kind of sound is /${sym}/?`, GN[s.group], [...Object.values(GN).filter((x) => x !== GN[s.group]), 'A consonant'])); }
  qs.push(build('b' + sym, `Which description matches /${sym}/?`, s.mouth.key, three((o) => o.mouth.key)));
  qs.push(build('c' + sym, `Which tip is right for /${sym}/?`, s.mistake, three((o) => o.mistake)));
  // name question: friendly name -> technical name (skip for plain letter names)
  const nm = soundName(sym);
  if (nm[0] && nm[0].length > 2) {
    const names = SOUNDS.filter((x) => x.sym !== sym && x.group === s.group).map((x) => soundName(x.sym)[1]).filter((v) => v && v !== nm[1]);
    const rng2 = seeded('d' + sym); const used = new Set(); const w = []; let g2 = 0;
    while (w.length < 3 && g2++ < 200 && names.length) { const v = names[rng2() % names.length]; if (!used.has(v)) { used.add(v); w.push(v); } }
    if (w.length === 3) qs.push(build('d' + sym, `"${nm[0]}" is the friendly name of /${sym}/. What is its technical name?`, nm[1], w));
  }
  return qs;
}
export function getQuiz(kind, id) {
  if (kind === 'phonics') return phonicsQuiz(id);
  if (kind === 'grammar') { const r = allRules().find((x) => x.id === id); return r ? fixed('gr' + id, r.check) : null; }
  if (kind === 'pattern') { const p = PATTERNS.find((x) => x.id === id); return p ? fixed('pt' + id, p.check) : null; }
  if (kind === 'vowels' && id === 'all') return fixed('vw', VOWEL_CHECK);
  return null;
}
