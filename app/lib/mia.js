// Reham's replies — local rule set only, no LLM. Classifies the learner's
// line by topic / sentiment / error type and asks a topic-specific
// follow-up. Never repeats the same generic line twice in a row
// (callers pass the previous reply and we avoid it).
const TOPICS = [
  { name: 'family', words: ['mother','mom','mum','father','dad','sister','brother','family','parents','grandma','grandpa','cousin','baby','son','daughter'], follow: ['Tell me about your family — who makes you laugh the most, and why?', 'What is one happy memory with your family? Tell me in two sentences.'] },
  { name: 'school', words: ['school','teacher','lesson','homework','exam','class','student','subject','maths','science','english','history'], follow: ['What is your favourite subject at school, and why do you like it?', 'Tell me about your teacher — what makes their lessons good?'] },
  { name: 'food', words: ['food','eat','pizza','rice','chicken','coffee','tea','breakfast','lunch','dinner','cook','restaurant','hungry','cake'], follow: ['What is your favourite food? Describe it — and tell me who cooks it best!', 'If you could cook one dish for me, what would it be, and why?'] },
  { name: 'hobbies', words: ['football','music','song','game','read','book','film','movie','swim','draw','paint','sport','play','guitar','dance','hobby'], follow: ['Tell me about your hobby — when did you start, and what do you love about it?', 'What is the best book or film you enjoyed lately? Tell me the story in a few sentences.'] },
  { name: 'travel', words: ['travel','trip','holiday','beach','city','country','plane','train','visit','london','paris','cairo','hotel','tour'], follow: ['Where would you love to travel one day? Tell me what you would see and do there.', 'Tell me about a trip you remember — where did you go, and what happened?'] },
  { name: 'feelings', words: ['happy','sad','tired','worried','nervous','excited','angry','bored','proud','scared','afraid','lonely','stressed'], follow: ['How are you feeling today, and what made you feel that way? Tell me more.', 'What helps you feel better when you feel like that?'] },
];
const GENERIC = [
  'Nice — tell me more about that. What happened next?',
  'Interesting! Can you add one more detail, with "because"?',
  'Good! Now tell me: what did you think about it, and why?',
];
export function classifyLine(text) {
  const low = String(text || '').toLowerCase();
  const words = low.replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
  let topic = null;
  for (const t of TOPICS) {
    if (t.words.some((w) => words.includes(w) || low.includes(w))) { topic = t; break; }
  }
  const happy = /\b(happy|excited|love|loved|great|amazing|wonderful|fantastic)\b/.test(low);
  const sad = /\b(sad|tired|worried|nervous|difficult|hard|angry|bored|scared|afraid)\b/.test(low);
  const sentiment = happy ? 'happy' : sad ? 'sad' : 'neutral';
  const isQuestion = String(text || '').trim().endsWith('?');
  const short = words.length < 4;
  const key = words.filter((w) => w.length > 3 && !['that','this','with','about','because','would','could','really','think','very'].includes(w)).pop() || '';
  return { topic: topic?.name || null, sentiment, isQuestion, short, key };
}
export function miaReplyFor(text, prevReply, name = '') {
  const t = String(text || '').trim();
  const c = classifyLine(t);
  const n = name && name !== 'friend' ? name : '';
  const pool = [];
  if (c.isQuestion) pool.push(`Good question${n ? ', ' + n : ''}! ${c.key ? `About “${c.key}” — ` : ''}my answer is: it depends! What do YOU think? Tell me your opinion in one or two sentences.`);
  if (c.sentiment === 'happy') pool.push(`I love that energy${n ? ', ' + n : ''}! ${c.key ? `“${c.key}” sounds wonderful. ` : ''}Can you tell me more — what made it so good?`);
  if (c.sentiment === 'sad') pool.push(`I understand — ${c.key ? `“${c.key}” ` : 'that '}can feel hard sometimes. What helped you, or what would help next time?`);
  if (c.topic) {
    const def = TOPICS.find((x) => x.name === c.topic);
    pool.push(...def.follow);
  }
  if (c.short) pool.push('Thanks! Now can you say a little more? Add a reason with “because” — for example, “I like it because…”.');
  if (c.key) pool.push(`You said “${c.key}” — interesting${n ? ', ' + n : ''}! Tell me more about that. What happened, and how did you feel?`);
  pool.push(...GENERIC);
  pool.push(`Nice${n ? ', ' + n : ''} — tell me more about that. What happened next?`);
  const pick = pool.find((r) => r !== prevReply) || GENERIC[0];
  return pick;
}
