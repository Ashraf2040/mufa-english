// Original placement questions. P(level, skill, text, question, options, answerIndex)
// skill: G grammar, V vocabulary, R reading (text shown), L listening (text is read aloud, hidden), S speaking (text is the target to say; scored from what the browser heard)
import { scoreHeard } from '../lib/speakScore';
const P = (lv, sk, text, q, o, a) => ({ lv, sk, text, q, o, a });
export const PLEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const SKILL_NAME = { G: 'Grammar', V: 'Vocabulary', R: 'Reading', L: 'Listening', S: 'Speaking' };
export const SPEAK_PASS = 75;
const RAW = [
  P('A1', 'G', '', 'My sister ___ a nurse.', ['am', 'is', 'are', 'be'], 1),
  P('A1', 'G', '', 'We ___ from Jeddah.', ['is', 'am', 'are', 'be'], 2),
  P('A1', 'V', '', 'You drink it in the morning. It is hot, and many people add milk. What is it?', ['tea', 'shoes', 'table', 'window'], 0),
  P('A1', 'V', '', 'Which word is a day of the week?', ['Monday', 'March', 'Summer', 'Morning'], 0),
  P('A1', 'R', 'Omar has a small shop. He opens it at eight o\'clock. He sells bread and milk.', 'What does Omar sell?', ['Shoes', 'Bread and milk', 'Phones', 'Cars'], 1),
  P('A1', 'R', 'Lina is ten. She likes red and blue. She has a cat called Mimi.', 'What is the cat\'s name?', ['Lina', 'Red', 'Mimi', 'Blue'], 2),
  P('A1', 'L', 'My name is Sara. I live in Riyadh. I have two brothers.', 'How many brothers does Sara have?', ['One', 'Two', 'Three', 'None'], 1),
  P('A1', 'L', 'The bus leaves at half past nine.', 'When does the bus leave?', ['9:15', '9:30', '9:45', '10:30'], 1),
  P('A2', 'G', '', 'Yesterday we ___ to the market.', ['go', 'goes', 'went', 'going'], 2),
  P('A2', 'G', '', 'This bag is ___ than that one.', ['cheap', 'cheaper', 'cheapest', 'more cheap'], 1),
  P('A2', 'V', '', 'A person who cooks food in a restaurant is a ___.', ['driver', 'chef', 'pilot', 'doctor'], 1),
  P('A2', 'V', '', 'If you do not like something, you say: "I ___ it."', ['hate', 'borrow', 'wear', 'carry'], 0),
  P('A2', 'R', 'Dear Hana, thank you for your invitation. I can\'t come on Friday because I have to visit my grandmother. Can we meet on Saturday instead? Best wishes, Reem', 'Why can\'t Reem come on Friday?', ['She is ill', 'She works', 'She is visiting her grandmother', 'She is travelling'], 2),
  P('A2', 'R', 'The new library opens next Monday. It will be open from 9 a.m. to 8 p.m. every day except Friday. Membership is free for students.', 'Who gets free membership?', ['Everyone', 'Teachers', 'Students', 'Children only'], 2),
  P('A2', 'L', 'Excuse me, how do I get to the station? Go straight, then turn left at the bank. It is next to the post office.', 'Where is the station?', ['Next to the bank', 'Next to the post office', 'Behind the school', 'Opposite the hotel'], 1),
  P('A2', 'L', 'I\'m sorry, the blue shirt is sold out. We have it in green and in black, and both are twenty riyals.', 'What does the shop have?', ['Blue and black', 'Green and black', 'Only green', 'Blue and green'], 1),
  P('B1', 'G', '', 'I ___ in this city since 2018.', ['live', 'lived', 'have lived', 'am living'], 2),
  P('B1', 'G', '', 'If it ___ tomorrow, we will cancel the trip.', ['rains', 'will rain', 'rained', 'would rain'], 0),
  P('B1', 'V', '', 'I need to ___ my passport before the trip. It runs out next month.', ['renew', 'rent', 'remove', 'repeat'], 0),
  P('B1', 'V', '', 'He was very ___ about the exam, so he could not sleep.', ['anxious', 'generous', 'curious', 'furious'], 0),
  P('B1', 'R', 'Many people think working from home is easier. In fact, it can be hard to separate work from rest. Some workers say they finish later and take fewer breaks than in the office.', 'What is the writer\'s main point?', ['Offices are cheaper', 'Home working is not always easier', 'Everyone should work at home', 'Breaks are bad'], 1),
  P('B1', 'R', 'The museum asks visitors not to use flash photography, as it can damage old paintings. Photos without flash are welcome, and guides are available in three languages.', 'What is NOT allowed?', ['Taking any photo', 'Flash photography', 'Asking a guide', 'Visiting with children'], 1),
  P('B1', 'L', 'The meeting has been moved from Tuesday to Thursday because the manager is travelling. It will still start at ten, but in room four, not room two.', 'What has NOT changed?', ['The day', 'The room', 'The start time', 'The manager'], 2),
  P('B1', 'L', 'I used to take the bus, but now I cycle to work. It is faster, and it saves me money, though it is tiring when it is hot.', 'Why does the speaker cycle?', ['It is cooler', 'It is faster and cheaper', 'The bus is full', 'It is a hobby'], 1),
  P('B2', 'G', '', 'If I ___ about the traffic, I would have left earlier.', ['knew', 'had known', 'would know', 'have known'], 1),
  P('B2', 'G', '', 'The new bridge ___ at the moment.', ['is building', 'is being built', 'has built', 'builds'], 1),
  P('B2', 'V', '', 'The company decided to ___ the contract because the terms were unfair.', ['terminate', 'illustrate', 'estimate', 'demonstrate'], 0),
  P('B2', 'V', '', 'Her speech was so ___ that nobody could stop listening.', ['compelling', 'compulsory', 'compact', 'complacent'], 0),
  P('B2', 'R', 'Although electric cars produce no exhaust, critics point out that making their batteries needs a lot of energy and rare metals. Supporters answer that over its lifetime an electric car still causes less pollution than a petrol one.', 'What do supporters of electric cars claim?', ['Making batteries costs nothing', 'Across their whole life they still pollute less', 'Petrol cars never pollute', 'Electric cars have no downsides'], 1),
  P('B2', 'R', 'The survey did not prove that coffee improves memory; it only showed that regular drinkers scored slightly higher. Other factors, such as age and sleep, may explain the difference.', 'What does the writer suggest?', ['Coffee has been shown to improve memory', 'The link may be explained by other factors', 'Coffee drinkers sleep less', 'Age is the only cause'], 1),
  P('B2', 'L', 'I\'d have called you sooner, but my phone ran out of battery and I couldn\'t find a charger anywhere. By the time I got home, it was far too late.', 'Why didn\'t the speaker call?', ['The speaker lost the phone', 'The speaker could not charge the phone in time', 'The speaker got home too early', 'The charger was broken at home'], 2),
  P('B2', 'L', 'The proposal has its merits, but I\'m afraid the budget simply won\'t stretch that far this year. Perhaps we could revisit it in spring.', 'What does the speaker mean?', ['The plan is good and can start now', 'The plan is good but cannot be afforded yet', 'The plan is weak and should be dropped', 'The plan must be finished by spring'], 1),
  P('C1', 'G', '', 'Never ___ such a stunning view.', ['I have seen', 'have I seen', 'I saw', 'had seen I'], 1),
  P('C1', 'G', '', 'The manager insisted that every report ___ submitted by noon.', ['is', 'be', 'was', 'being'], 1),
  P('C1', 'V', '', 'The minister gave an ___ answer, avoiding the question without lying.', ['evasive', 'exclusive', 'excessive', 'explicit'], 0),
  P('C1', 'V', '', 'His ___ remarks about the project were not helpful, and they upset the team.', ['disparaging', 'dispensable', 'dispersed', 'discrete'], 0),
  P('C1', 'R', 'Far from being a recent invention, the concept of a universal basic income has been floated, in various guises, for centuries. What has changed is not the idea but the context: automation has lent it an urgency that earlier proposals lacked.', 'According to the passage, what is new about the idea today?', ['The idea itself', 'The sense of urgency around it', 'Its history', 'Its cost to governments'], 1),
  P('C1', 'R', 'Scarcely had the findings been published when several researchers questioned the sampling method. The authors, unperturbed, noted that the limitation had been acknowledged in the paper itself.', 'How did the authors react?', ['They withdrew the paper', 'They said the limitation was already acknowledged', 'They changed the sampling method', 'They accepted the criticism fully'], 1),
  P('C1', 'L', 'It would be naive to assume that the policy will pass unopposed. Having said that, its backers have done their homework, and few expect it to fail outright.', 'What is the speaker\'s view?', ['It will pass without any opposition', 'It will meet opposition but probably succeed', 'It will probably fail', 'It has too little support to continue'], 1),
  P('C1', 'L', 'Rather than dismissing the critics, she took their objections on board, which, paradoxically, strengthened her position.', 'What did she do?', ['Ignored the critics and stayed firm', 'Took the objections seriously and became stronger', 'Gave in to the critics and lost support', 'Answered the critics angrily'], 1),
  P('A1', 'S', 'hello', 'Say this word.', [], 0),
  P('A1', 'S', 'My name is Sara.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'Where is the station?', 'Say this sentence.', [], 0),
  P('A2', 'S', 'I usually drink coffee in the morning.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'I have lived in this city for five years.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'Could you repeat that more slowly, please?', 'Say this sentence.', [], 0),
  P('B2', 'S', 'Although it was raining, we decided to go out.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'The negotiations have been postponed until next month.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'Nevertheless, the results were inconclusive.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'The committee reached a unanimous decision despite considerable pressure.', 'Say this sentence.', [], 0),
];
export const PLACEMENT = RAW.map((x, i) => ({ id: 'p' + i, ...x }));
export const publicItem = (it) => ({ id: it.id, lv: it.lv, sk: it.sk, text: it.text, q: it.q, o: it.o });
export const byId = (id) => PLACEMENT.find((x) => x.id === id);
export const ORDER4 = ['G', 'V', 'R', 'L'];
export const ORDER5 = ['G', 'V', 'R', 'L', 'S'];
export const START_PTRS = { G: 2, V: 2, R: 2, L: 2, S: 2 };
export const maxQ = (order) => order.length * 5;
// Each skill has its own difficulty pointer, so easy listening or reading streaks cannot lift grammar questions.
export function nextQuestion(asked, ptrs, order = ORDER4) {
  const sk = order[asked.length % order.length];
  const used = new Set(asked.map((x) => x.id));
  const base = ptrs[sk];
  for (let d = 0; d < 5; d++) for (const j of d ? [base + d, base - d] : [base]) {
    if (j < 0 || j > 4) continue;
    const p = PLACEMENT.find((x) => x.sk === sk && x.lv === PLEVELS[j] && !used.has(x.id)); if (p) return p;
  }
  return PLACEMENT.find((x) => order.includes(x.sk) && !used.has(x.id)) || null;
}
// Staircase per skill: two right in a row at the same level moves up, two wrong moves down.
export function nextPtrs(ptrs, history, sk) {
  const h = history.filter((x) => x.sk === sk).slice(-2); const cur = ptrs[sk];
  let n = cur;
  if (h.length === 2 && h.every((x) => x.lvIdx === cur)) { if (h.every((x) => x.ok)) n = Math.min(4, cur + 1); else if (h.every((x) => !x.ok)) n = Math.max(0, cur - 1); }
  return { ...ptrs, [sk]: n };
}
export const isRight = (it, a) => (it.sk === 'S' ? scoreHeard(it.text, a?.heard || []).score >= SPEAK_PASS : a?.a === it.a);
// Score from the raw answers. Each skill gets a level (highest level where at least half of its questions were right).
// The overall level is the equal-weight average of the skills that were tested (speaking only if it was tested), rounded down.
export function scorePlacement(answers) {
  const per = {}; const skills = {}; const sl = {};
  let n = 0; const seen = new Set();
  for (const a of answers) {
    const it = byId(a.id); if (!it || seen.has(a.id)) continue; seen.add(a.id); n++;
    const ok = isRight(it, a);
    per[it.lv] = per[it.lv] || { t: 0, c: 0 }; per[it.lv].t++; if (ok) per[it.lv].c++;
    skills[it.sk] = skills[it.sk] || { t: 0, c: 0 }; skills[it.sk].t++; if (ok) skills[it.sk].c++;
    sl[it.sk] = sl[it.sk] || {}; sl[it.sk][it.lv] = sl[it.sk][it.lv] || { t: 0, c: 0 }; sl[it.sk][it.lv].t++; if (ok) sl[it.sk][it.lv].c++;
  }
  const idxOf = (k) => { let r = 0; PLEVELS.forEach((lv, i) => { const x = sl[k] && sl[k][lv]; if (x && x.c / x.t >= 0.5) r = i; }); return r; };
  const tested = ORDER5.filter((k) => skills[k] && skills[k].t > 0);
  const speakingTested = !!(skills.S && skills.S.t >= 3);
  const used = ORDER5.filter((k) => k !== 'S' || speakingTested);
  const si = {}; for (const k of used) si[k] = idxOf(k);
  // Equal weight: the level is the average of the tested skill levels, rounded down (a level must be earned on average).
  const mix = used.reduce((t, k) => t + si[k], 0) / used.length;
  const idx = Math.max(0, Math.min(4, Math.floor(mix + 0.001)));
  const allC = Object.values(skills).reduce((q, x) => q + x.c, 0);
  const vals = used.map((k) => si[k]); const spread = Math.max(...vals) - Math.min(...vals);
  const level = PLEVELS[idx];
  const sk = {}; const skl = {};
  for (const k of used) { sk[SKILL_NAME[k]] = Math.round((skills[k].c / skills[k].t) * 100); skl[SKILL_NAME[k]] = PLEVELS[si[k]]; }
  return { level, n, correct: allC, skills: sk, skillLevels: skl, per, capped: spread >= 2, speakingTested };
}
