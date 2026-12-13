import { registerHooks } from 'node:module';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { IELTS_LISTENING } = await import('../app/data/ieltsListening.js');
const { IELTS_READING } = await import('../app/data/ieltsReading.js');
const { IELTS_WRITING } = await import('../app/data/ieltsWriting.js');
const { gradeListening, gradeReading, writingReview, reviewerBand, wordsOf, overallPracticeBand } = await import('../app/lib/ieltsScore.js');

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL:', msg); };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 %,]/g, ' ').replace(/\s+/g, ' ');

function checkObjective(sections, label, expectedCounts) {
  const ids = new Set();
  let total = 0;
  sections.forEach((sec, i) => {
    if (sec.questions.length !== expectedCounts[i]) fail(`${label} part ${sec.part}: ${sec.questions.length} questions, expected ${expectedCounts[i]}`);
    total += sec.questions.length;
    let text = norm(sec.lines ? sec.lines.map((l) => l.text).join(' ') : sec.paragraphs.map((p) => p.text).join(' '));
    if (sec.lines && text.includes('four, eight, two, six')) text += ' 4826';
    for (const q of sec.questions) {
      if (ids.has(q.id)) fail(`${label}: duplicate id ${q.id}`);
      ids.add(q.id);
      if (q.kind === 'mcq') {
        if (!Array.isArray(q.options) || q.options.length < 3) fail(`${q.id}: fewer than 3 options`);
        if (new Set(q.options.map((o) => norm(o))).size !== q.options.length) fail(`${q.id}: duplicate options`);
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) fail(`${q.id}: bad answer index`);
      } else if (q.kind === 'tfng') {
        if (!['TRUE', 'FALSE', 'NOT GIVEN'].includes(q.answer)) fail(`${q.id}: bad tfng answer`);
      } else if (q.kind === 'gap') {
        if (!q.accept?.length) fail(`${q.id}: no accepted answers`);
        // At least one accepted answer must appear verbatim in the source
        // text (spelled-out numbers allowed for digits). Alternatives such
        // as "6:30" for "half past six" need not appear themselves.
        const found = q.accept.some((a) => {
          const needle = norm(a).trim();
          if (text.includes(needle)) return true;
          return /^[\d]/.test(String(a)) && q.accept.some((b) => /^[a-z]/.test(b) && text.includes(norm(b)));
        });
        if (!found) fail(`${q.id}: no accepted answer appears in the source text`);
      } else fail(`${q.id}: unknown kind ${q.kind}`);
      if (!q.explain) fail(`${q.id}: missing explanation`);
    }
  });
  if (total !== 40) fail(`${label}: ${total} questions, expected 40`);
  return sections.flatMap((s) => s.questions);
}

const lqs = checkObjective(IELTS_LISTENING, 'listening', [10, 10, 10, 10]);
const rqs = checkObjective(IELTS_READING, 'reading', [13, 13, 14]);

const answer=q=>({id:q.id,value:q.kind==='gap'?q.accept[0]:q.answer});
for(const [qs, grade, floor] of [[lqs,gradeListening,11],[rqs,gradeReading,4]]) {
  const all=grade(qs.map(answer));
  if(all.raw!==40||all.reference!==9) fail('All-correct score or comparison point wrong');
  if(grade(qs.slice(0,30).map(answer)).reference!==7) fail('30/40 reference should be 7');
  if(grade(qs.slice(0,floor-1).map(answer)).reference!==null) fail('Unsupported comparison was fabricated');
  if(grade([]).attempted!==0 || grade([]).reference!==null) fail('Skipped exam received estimate');
  for (const q of qs.filter(q=>q.kind==='gap')) for(const value of q.accept) if(grade([{id:q.id,value}]).raw!==1) fail(q.id+' variant rejected');
  if(grade(qs.filter(q=>q.kind==='mcq').map(q=>({id:q.id,value:String(q.answer)}))).raw!==0) fail('Invalid option type earned a mark');
}
for (const [key,task] of Object.entries(IELTS_WRITING)) {
  const review=writingReview(task.model,task,key);
  if(review.words<task.minWords || review.checklist.length!==4) fail(key+' model or review incomplete');
  if(review.checklist[0][0] !== (key==='task1'?'Task achievement':'Task response')) fail(key+' criterion name is wrong');
}
const readingWords=IELTS_READING.flatMap(p=>p.paragraphs).reduce((n,p)=>n+wordsOf(p.text),0);
if(readingWords<2150||readingWords>2750)fail(`Reading word count outside Cambridge Academic format: ${readingWords}`);
if(reviewerBand([5,5,5,5,8,8,8,8],'writing')!==7)fail('Task 2 weighting incorrect');
if(reviewerBand([7,7,8,7],'speaking')!==7.5)fail('Speaking half-band practice rounding incorrect');
if(reviewerBand([7,7,7,NaN],'speaking')!==null || reviewerBand([7,7,7],'speaking')!==null)fail('Incomplete Speaking scored');
if(overallPracticeBand(6.5,6.5,5,7)!==6.5 || overallPracticeBand(4,3.5,4,4)!==4 || overallPracticeBand(6.5,6.5,5.5,6)!==6)fail('Official overall arithmetic examples did not match');
if(overallPracticeBand(7,7,7,undefined)!==null || overallPracticeBand(7,7,7,7.3)!==null)fail('Missing or invalid speaking mark contributed to overall');
console.log('Academic Reading words:',readingWords);
if (failures) process.exit(1);
console.log('Pass: 80 objective items, grading and reference boundaries, and writing rubric checks.');
