// MUFA IELTS Preparation — Speaking test (same for Academic and GT).
// ORIGINAL practice questions in the official three-part format:
//   Part 1 — interview questions about you (4–5 minutes)
//   Part 2 — the cue card: 1 minute to prepare, speak for up to 2 minutes
//   Part 3 — a discussion linked to the Part 2 topic (4–5 minutes)
// Model answers give the assessor topic context and are shown after the exam.

export const IELTS_SPEAKING = {
  part1: {
    label: 'Part 1 — Interview',
    seconds: null,
    questions: [
      { id: 's1q1', q: 'Let’s talk about your home. Do you live in a house or an apartment? What do you like most about it?', model: 'I live in an apartment in the city centre. It is small but very bright, and what I like most is the balcony — I drink my morning coffee there and watch the street wake up. The location is also perfect because I can walk to work in fifteen minutes.' },
      { id: 's1q2', q: 'Do you prefer to spend your free time alone or with other people? Why?', model: 'With other people, definitely. I recharge by being around friends — we cook together or play football. That said, I do protect one quiet evening a week for reading, because I think everyone needs a little time alone to think.' },
      { id: 's1q3', q: 'Did you enjoy learning English at school? Why or why not?', model: 'Honestly, not at first — it was all grammar lists and memorising. I started to enjoy it when I found English films and songs, because suddenly the language was connected to things I actually cared about. Now I learn something new every day and I genuinely like it.' },
    ],
  },
  part2: {
    label: 'Part 2 — The cue card',
    prepSeconds: 60,
    speakSeconds: 120,
    card: {
      title: 'Describe a skill you would like to learn.',
      points: ['what the skill is', 'why you want to learn it', 'how you would learn it', 'and explain how it would change your life.'],
    },
    followUp: { id: 's2q1', q: 'Do you think you will actually start learning this skill soon?', model: 'Yes, I have already taken the first step — I downloaded a course and set aside thirty minutes every evening. Starting small makes it much more likely that I will actually continue.' },
    model: 'A skill I would love to learn is playing the oud, a traditional instrument. I have always loved its warm sound at family gatherings, and music feels like a language I understand emotionally but cannot yet speak. I would learn it with a mix of online lessons and a teacher once a week, practising twenty minutes every evening after work. I know progress would be slow at first, and my fingers would hurt, but I think that is part of the pleasure — feeling yourself improve week by week. Learning the oud would change my life in two ways. It would give me a way to relax that has nothing to do with screens, and it would connect me more deeply to my culture. One day I would love to play at a family celebration and see my grandfather’s face. That picture keeps me motivated.',
  },
  part3: {
    label: 'Part 3 — Discussion',
    seconds: null,
    questions: [
      { id: 's3q1', q: 'Is it better to learn a new skill from a teacher or by yourself? Why?', model: 'Both have their place. A teacher corrects your mistakes early, before they become habits, and that saves months. But self-study builds independence and lets you learn at your own pace. I think the best combination is a teacher at the beginning, then independent practice once you have solid foundations.' },
      { id: 's3q2', q: 'Some people say that practical skills are more valuable than academic knowledge. Do you agree?', model: 'I think they answer different needs. Practical skills — cooking, repairing things, managing money — make daily life run smoothly. Academic knowledge teaches you how to think and how to keep learning. A society needs engineers and electricians equally, so I would not rank one above the other.' },
      { id: 's3q3', q: 'How do you think technology will change the way people learn skills in the future?', model: 'It will make learning far more personal. Apps already adjust to your level, and virtual reality will let people practise surgery or car repair safely before touching the real thing. What technology cannot replace is motivation — the desire to improve still has to come from the learner.' },
    ],
  },
};
