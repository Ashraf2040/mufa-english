import { A1 } from './a1';
import { GVIDEOS } from './videos';
const LEVELS = { A1 };
export const GLEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const rulesFor = (lv) => (LEVELS[lv] || []).map((r) => ({ ...r, level: lv, video: GVIDEOS[r.id] || null }));
export const allRules = () => GLEVELS.flatMap(rulesFor);
export const topicsFor = (lv) => { const out = []; for (const r of rulesFor(lv)) { let t = out.find((x) => x.topic === r.topic); if (!t) { t = { topic: r.topic, rules: [] }; out.push(t); } t.rules.push(r); } return out; };
