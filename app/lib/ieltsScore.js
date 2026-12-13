import { IELTS_LISTENING } from '../data/ieltsListening';
import { IELTS_READING } from '../data/ieltsReading';

// Published IDP comparison points. The MUFA form is not calibrated against IELTS.
const LISTENING = [[39,9],[37,8.5],[35,8],[32,7.5],[30,7],[26,6.5],[23,6],[18,5.5],[16,5],[13,4.5],[11,4]];
const ACADEMIC = [[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],[23,6],[19,5.5],[15,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5]];
const normalize = v => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[‘’]/g, "'");
export const answersToList = map => Object.entries(map).map(([id,value]) => ({id,value}));
export function gradeObjective(sections, answers, table = []) {
  const map = new Map(answers.map(a => [a.id,a.value]));
  const results = sections.flatMap(section => section.questions.map(q => {
    const value = map.get(q.id);
    const attempted = q.kind === 'mcq' ? Number.isInteger(value) && value >= 0 && value < q.options.length : typeof value === 'string' && !!value.trim();
    const ok = attempted && (q.kind === 'gap' ? q.accept.some(a => normalize(a) === normalize(value)) : q.answer === value);
    return {id:q.id, attempted, ok};
  }));
  const raw = results.filter(r => r.ok).length;
  const attempted = results.filter(r => r.attempted).length;
  return {raw, total:results.length, attempted, reference: attempted ? table.find(([min]) => raw >= min)?.[1] ?? null : null, results};
}
export const gradeListening = answers => gradeObjective(IELTS_LISTENING, answers, LISTENING);
export const gradeReading = answers => gradeObjective(IELTS_READING, answers, ACADEMIC);
export const wordsOf = text => (String(text).match(/[\p{L}\p{N}]+(?:[.’'-][\p{L}\p{N}]+)*/gu) || []).length;
export function writingReview(text, task, taskKey) {
  const words = wordsOf(text);
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0;
  return {words, paragraphs, minimum:task.minWords, checklist:[
    [taskKey === 'task1' ? 'Task achievement' : 'Task response', taskKey === 'task1' ? 'Did you give an overview, select the main changes and compare figures accurately?' : 'Did you discuss both views, give your own position and support it with reasons or examples?'],
    ['Coherence and cohesion', 'Can the reader follow your ideas in order? Does each paragraph have a clear purpose?'],
    ['Lexical resource', 'Are your words precise and natural? Check spelling and avoid unnecessary repetition.'],
    ['Grammatical range and accuracy', 'Check verb forms, articles and punctuation. Are your longer sentences clear and correct?'],
  ]};
}

// Practice convention: retain full precision through criterion weighting,
// then round the section once to the nearest half, ties up. These inputs
// describe human review, not independent MUFA validation or official scores.
export function reviewerBand(marks, skill) {
  const length = skill === 'writing' ? 8 : skill === 'speaking' ? 4 : 0;
  if (!length || marks.length !== length || !marks.every(n => Number.isInteger(n) && n >= 0 && n <= 9)) return null;
  const mean = skill === 'writing' ? marks.reduce((sum,n,i)=>sum+n*(i<4?1:2),0)/12 : marks.reduce((sum,n)=>sum+n,0)/4;
  return Math.round(mean*2)/2;
}

// Practice arithmetic only. No AI transcription or feedback enters this calculation.
export function overallPracticeBand(listening, reading, writing, speaking) {
  const marks = [listening, reading, writing, speaking];
  if (!marks.every(n => Number.isFinite(n) && n >= 0 && n <= 9 && Number.isInteger(n * 2))) return null;
  return Math.round(marks.reduce((a, b) => a + b, 0) / 2) / 2;
}
