import { A1 } from './a1';
import { A2 } from './a2';
import { B1 } from './b1';
import { B2 } from './b2';
import { C1 } from './c1';

const LEVELS = { A1, A2, B1, B2, C1 };
export const VLEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const groupsFor = (lv) => LEVELS[lv] || [];
export const wordsFor = (lv) => groupsFor(lv).flatMap((g) => g.words.map((w) => ({ ...w, topic: g.topic })));
export const wordCount = (lv) => groupsFor(lv).reduce((n, g) => n + g.words.length, 0);
