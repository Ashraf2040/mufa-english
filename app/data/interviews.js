// Interview types and difficulty levels for the Interview tab.
// The original teacher interview keeps its own bank in content.js
// (INTERVIEW_QUESTIONS + subject swaps). New types live here, all with
// the same 11-question / 4-phase shape so the room, HUD, scoring and
// report work unchanged.

export const INTERVIEW_TYPES = [
  { id: 'teaching', label: 'Teaching job', blurb: 'International school vacancy, with Ms. Carter from HR.', subjects: true },
  { id: 'scholarship', label: 'Scholarship', blurb: 'A scholarship committee interview for study abroad.' },
  { id: 'university', label: 'University admission', blurb: 'An admission interview for your dream university.' },
  { id: 'ielts', label: 'IELTS speaking', blurb: 'Parts 1, 2 and 3 of the real IELTS speaking test.' },
];

export const INTERVIEW_DIFFICULTIES = [
  { id: 'standard', label: 'Standard', blurb: '11 questions, a follow-up only when an answer is too short.' },
  { id: 'challenging', label: 'Challenging', blurb: 'Ms. Carter asks a follow-up after EVERY answer and expects more detail.' },
];

const SCHOLARSHIP = [
  { phase: 'About You', q: 'Tell us about yourself and your studies so far.', model: 'I am a dedicated student from Egypt, finishing my degree with strong grades. I balance my studies with volunteer tutoring, which taught me how to explain ideas clearly and manage my time well.' },
  { phase: 'About You', q: 'Why do you deserve this scholarship?', model: 'I combine strong results with real commitment: I study hard, I help my community, and I have a clear plan for my field. This scholarship is not just funding for me — it is the one door I cannot open alone.' },
  { phase: 'About You', q: 'What achievement are you most proud of?', model: 'I am most proud of organising a free English club at my school. It started with five students and grew to forty, because I kept it practical, friendly and consistent every week.' },
  { phase: 'Goals & Plans', q: 'What will you study, and why this field?', model: 'I will study education technology, because I have seen how good tools can reach students who have no access to great teachers. I want to build those tools for schools like mine.' },
  { phase: 'Goals & Plans', q: 'How will this scholarship change your future?', model: 'It lets me study at a level I could never afford, learn from leading researchers, and return home with skills my community actually needs. It changes not only my future, but the students I will serve.' },
  { phase: 'Goals & Plans', q: 'Where do you see yourself in ten years?', model: 'In ten years I see myself leading an education programme in Egypt, training teachers and building learning tools in Arabic and English, measured by the results of real students.' },
  { phase: 'Character', q: 'Tell us about a challenge you overcame.', model: 'In my second year I failed an important exam. I asked for feedback, rebuilt my study method, and topped the class the following term. That failure taught me more than any success.' },
  { phase: 'Character', q: 'How do you contribute to your community?', model: 'I tutor younger students in English every weekend, and I helped translate health information for families in my neighbourhood. Small, regular help matters more to me than one big gesture.' },
  { phase: 'Character', q: 'What would you do if you struggled in a course abroad?', model: 'I would act early: speak to the professor in office hours, join a study group, and use the writing centre. Asking for help quickly is a strength, not a weakness.' },
  { phase: 'Your Questions', q: 'What questions do you have for the committee?', model: 'I would love to know how scholars are mentored during the programme, and whether there are chances to connect with past scholars working in my field.' },
  { phase: 'Your Questions', q: 'Is there anything else you would like us to know?', model: 'Only that I understand the responsibility that comes with this award. If you invest in me, I will return that investment to my community many times over.' },
];

const UNIVERSITY = [
  { phase: 'About You', q: 'Tell me about yourself.', model: 'I am a curious, hard-working student from Jeddah. I love science and languages, I read every day, and I teach what I learn to my younger cousins — explaining things is how I really understand them.' },
  { phase: 'About You', q: 'Why do you want to study at our university?', model: 'Your programme combines strong theory with real projects from the first year, and your labs are open to undergraduates. That mix of rigour and practice is exactly how I learn best.' },
  { phase: 'About You', q: 'What subjects did you enjoy most at school, and why?', model: 'Physics and English. Physics because it explains the world with simple, beautiful rules; English because it connects me to people and ideas far beyond my city.' },
  { phase: 'Motivation', q: 'Why this major?', model: 'I chose computer science because I already build small apps, and every project shows me how much more there is to learn. I want the deep foundations: algorithms, systems, and how to think about hard problems.' },
  { phase: 'Motivation', q: 'What will you bring to our campus community?', model: 'Energy and reliability. I start clubs, I finish what I start, and I include people. At my school I grew a coding club from four friends into a team that won a national competition.' },
  { phase: 'Motivation', q: 'Describe a project or activity that matters to you.', model: 'I built a small study app for my classmates with quizzes and a progress tracker. Seeing forty students use it every day — and ask for features — taught me to listen, iterate and ship.' },
  { phase: 'Readiness', q: 'How do you handle pressure and deadlines?', model: 'I break big work into small daily pieces and start early, so deadlines rarely feel heavy. Under real pressure I prioritise ruthlessly: first the most important task, done well, then the rest.' },
  { phase: 'Readiness', q: 'University study is independent — how do you plan to manage it?', model: 'I already manage my own schedule: a weekly plan, spaced review, and office-hour questions when I am stuck. Independence is a habit for me, not a surprise.' },
  { phase: 'Readiness', q: 'What is one weakness you are working on?', model: 'I used to say yes to everything and spread myself thin. I am learning to choose fewer commitments and do them excellently — my grades and my sleep both improved.' },
  { phase: 'Your Questions', q: 'What questions do you have for us?', model: 'How do first-year students get into research or project teams? And what do your happiest students say made the difference in their first year?' },
  { phase: 'Your Questions', q: 'Is there anything else you would like us to know?', model: 'Just that I will make the most of this opportunity. I am not looking for the easiest path — I am looking for the place where I will grow the most and give the most back.' },
];

const IELTS = [
  { phase: 'Part 1 — You & Habits', q: "Let's talk about where you live. Do you live in a house or an apartment? What do you like about it?", model: 'I live in an apartment near the sea in Jeddah. It is not big, but it is bright, and I love that I can walk to the corniche in five minutes — that evening walk is the best part of my day.' },
  { phase: 'Part 1 — You & Habits', q: 'Do you enjoy reading? Why or why not?', model: 'I do, especially biographies and popular science. Reading in English helps me pick up natural phrases, and I always keep one book on my phone so I can read whenever I have ten free minutes.' },
  { phase: 'Part 1 — You & Habits', q: 'What do you usually do when you have free time?', model: 'I meet friends for coffee, I play football twice a week, and honestly I watch documentaries more than films. Free time recharges me, so I protect it.' },
  { phase: 'Part 2 — Long Turn', q: 'Describe a person who has inspired you. You should say: who this person is, how you know them, what they have done, and explain why they inspired you. You have one to two minutes.', model: 'I want to talk about my English teacher in secondary school, Mrs. Mona. I knew her for four years, and she completely changed how I see learning. She never laughed at mistakes — she turned them into lessons. She stayed after class to help anyone who asked, and she believed in me before I believed in myself. Because of her I became confident speaking English, and I decided to teach. That is why she inspires me: she changed lives quietly, one student at a time.' },
  { phase: 'Part 2 — Long Turn', q: 'Do you still keep in touch with this person?', model: 'Yes, we message each other a few times a year. I told her recently about my progress, and she was genuinely happy — great teachers never stop caring about their students.' },
  { phase: 'Part 3 — Discussion', q: 'Do you think role models are important for young people? Why?', model: 'Very important, but with a condition. A good role model shows what is possible and how to get there step by step. The danger is copying someone instead of learning from them — the best role models teach you to become yourself, not a copy.' },
  { phase: 'Part 3 — Discussion', q: 'How has the way people learn changed in your country in recent years?', model: 'It has moved online very quickly. Ten years ago learning meant a classroom and a textbook; now students watch lessons on their phones, join study groups in apps, and practise with AI tools. The best schools mix both — technology for practice, teachers for meaning.' },
  { phase: 'Part 3 — Discussion', q: 'Some people say experience teaches more than teachers do. Do you agree?', model: 'Partly. Experience makes lessons stick — you never forget a mistake that cost you something. But a good teacher saves you years of wrong turns. I think teachers give you the map, and experience teaches you to actually walk the road.' },
  { phase: 'Part 3 — Discussion', q: 'Do people in your country prefer to study abroad or at home? Why do you think that is?', model: 'Both, but studying abroad has become more popular because it offers wider programmes and stronger English. Still, many families prefer home universities — they are more affordable and keep students close to family. The trend now is a mix: study at home, then take a year abroad.' },
  { phase: 'Part 3 — Discussion', q: 'Do you think tests and exams are a fair way to measure ability?', model: 'They are fair for knowledge and quick thinking, but they miss creativity, teamwork and persistence. A single exam can also punish a nervous person who actually knows a lot. I would keep exams, but always combine them with projects and interviews.' },
  { phase: 'Closing', q: 'That is the end of the speaking test. Do you have any questions about what happens next?', model: 'Thank you. Just one: when will the results be available, and is there any feedback on the speaking section itself?' },
];

const BANKS = { scholarship: SCHOLARSHIP, university: UNIVERSITY, ielts: IELTS };

// Follow-up lines Ms. Carter uses. Standard difficulty: only when an
// answer is too short or thin. Challenging: after EVERY answer.
export const FOLLOW_UPS = [
  'Could you tell me a little more about that?',
  'Can you give me a specific example?',
  'Why is that important to you?',
  'Interesting — and what did you learn from it?',
  'How would that work in practice?',
];
export function followUpFor(questionIndex, challenging) {
  return FOLLOW_UPS[questionIndex % FOLLOW_UPS.length] + (challenging ? ' Take your time — I want the detail.' : '');
}

// Resolve the question bank for a type (+ subject for teaching).
export function interviewBank(type, teachingQuestions) {
  return BANKS[type] || teachingQuestions;
}

// The label shown on the whiteboard and report for each type.
export function interviewTitle(type, subject) {
  if (type === 'teaching') return subject || 'Teacher Interview';
  const t = INTERVIEW_TYPES.find((x) => x.id === type);
  return t ? t.label : 'Interview';
}

// Welcome and closing lines per type — the real stages of an interview.
export function welcomeLine(type, first, title) {
  const t = title || 'the interview';
  const lines = {
    teaching: `Welcome, ${first}! Please, have a seat. I am Ms. Carter from HR. Before we start — how are you today?`,
    scholarship: `Welcome, ${first}. Please, sit down. We have read your application with great interest. How are you feeling today?`,
    university: `Hello ${first}, welcome! Come in, make yourself comfortable. How was your journey here today?`,
    ielts: `Good afternoon. My name is Ms. Carter, and I am your examiner today. Can you tell me your full name, please?`,
  };
  return lines[type] || lines.teaching;
}
export function closingLine(type, first) {
  const lines = {
    teaching: `Thank you, ${first}. That was the last of our questions. We will review everything and be in touch very soon. Have a lovely day!`,
    scholarship: `Thank you, ${first}. The committee will now review all the interviews, and you will hear from us soon. Whatever happens, be proud of today.`,
    university: `That brings us to the end, ${first}. Thank you for your time and your honesty. We will be in touch soon — best of luck!`,
    ielts: `Thank you. That is the end of the speaking test. You did well to complete all three parts. Good luck with your results!`,
  };
  return lines[type] || lines.teaching;
}
