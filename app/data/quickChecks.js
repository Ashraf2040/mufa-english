// Original quick-check questions. Built from the content data so the server and the browser
// produce the exact same questions and answer positions (the server re-scores; scores are never trusted from the browser).
import { SOUNDS } from './phonics44';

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
  qs.push(build('a' + sym, `Is /${sym}/ a voiced or a voiceless sound?`, s.voiced ? 'Voiced (throat vibrates)' : 'Voiceless (no vibration)', [s.voiced ? 'Voiceless (no vibration)' : 'Voiced (throat vibrates)']));
  qs.push(build('b' + sym, `Which description matches /${sym}/?`, s.mouth.key, three((o) => o.mouth.key)));
  qs.push(build('c' + sym, `Which tip is right for /${sym}/?`, s.mistake, three((o) => o.mistake)));
  return qs;
}
export function getQuiz(kind, id) {
  if (kind === 'phonics') return phonicsQuiz(id);
  return null;
}
