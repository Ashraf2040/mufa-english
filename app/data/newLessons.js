// Imported from MUFA_new_lessons (Batch 1) and MUFA_new_lessons_batch2_long (Batch 2, long scripts).
// Split into chunk modules (each <100KB) for deployment upload limits.
// Ids rebuilt as `${level}-${skill}-${n}`; conversation ids normalised to lowercase `conv`.
import { LESSONS_1, CONVS_1 } from './newLessons1';
import { LESSONS_2, CONVS_2 } from './newLessons2';
import { LESSONS_3, CONVS_3 } from './newLessons3';
import { LESSONS_4, CONVS_4 } from './newLessons4';
import { LESSONS_5, CONVS_5 } from './newLessons5';
export const NEW_LESSONS = [...LESSONS_1, ...LESSONS_2, ...LESSONS_3, ...LESSONS_4, ...LESSONS_5];
export const NEW_CONVERSATIONS = [...CONVS_1, ...CONVS_2, ...CONVS_3, ...CONVS_4, ...CONVS_5];
