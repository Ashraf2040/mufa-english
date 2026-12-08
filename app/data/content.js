// All learning content for MUFA English. Real, playable content —
// no lorem ipsum, no empty placeholders.

import { NEW_LESSONS, NEW_CONVERSATIONS } from './newLessons';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const LEVEL_INFO = {
  A1: { name: 'Beginner', desc: 'First words, simple sentences, everyday survival English.' },
  A2: { name: 'Elementary', desc: 'Short conversations, past and future, daily routines.' },
  B1: { name: 'Intermediate', desc: 'Confident everyday English, opinions, plans and stories.' },
  B2: { name: 'Upper Intermediate', desc: 'Fluent discussion, argument, work and study English.' },
  C1: { name: 'Advanced', desc: 'Nuanced, precise English for professional and academic life.' },
};

export const SKILLS = ['Listening', 'Reading', 'Pronunciation', 'Grammar', 'Phonics', 'Real Life'];

// ---------- helpers ----------
function L(level, skill, n, title, script, questions, tip) {
  return { id: `${level}-${skill}-${n}`, level, skill, n, title, script, questions, tip };
}
function Q(q, options, answer) {
  return { q, options, answer };
}
function line(who, text) {
  return { who, text };
}

// ---------- LISTENING (movie-style spoken scenes) ----------
const LISTENING = {
  A1: [
    L('A1', 'Listening', 1, 'At the Café', [
      line('Reham', 'Good morning! Welcome to Sunny Café. What would you like today?'),
      line('Tom', 'Good morning. I would like a coffee, please. A small coffee.'),
      line('Reham', 'Of course. Would you like milk and sugar?'),
      line('Tom', 'Yes, milk, please. No sugar. How much is it?'),
      line('Reham', 'Three dollars, please.'),
      line('Tom', 'Here you are. Thank you very much.'),
      line('Reham', 'You are welcome. Have a nice day!'),
    ], [
      Q('What does Tom order?', ['A small coffee', 'A big tea', 'A sandwich'], 0),
      Q('Does Tom want sugar?', ['Yes', 'No', 'Two sugars'], 1),
      Q('How much is the coffee?', ['$3', '$5', '$2'], 0),
    ], 'Listen for numbers and polite words: please, thank you, would like.'),
    L('A1', 'Listening', 2, 'Meeting a New Friend', [
      line('Sara', 'Hello! My name is Sara. What is your name?'),
      line('Alex', 'Hi Sara. I am Alex. Nice to meet you!'),
      line('Sara', 'Nice to meet you too. Where are you from?'),
      line('Alex', 'I am from Brazil. And you?'),
      line('Sara', 'I am from Egypt. I live in Cairo.'),
      line('Alex', 'Great! Do you like English?'),
      line('Sara', 'Yes, I love it. I study every day.'),
    ], [
      Q('Where is Alex from?', ['Egypt', 'Brazil', 'Spain'], 1),
      Q('Where does Sara live?', ['Cairo', 'Rio', 'London'], 0),
      Q('How often does Sara study English?', ['Every day', 'Every week', 'Never'], 0),
    ], 'Greetings: "Nice to meet you" — answer with "Nice to meet you too".'),
  ],
  A2: [
    L('A2', 'Listening', 1, 'A Weekend Plan', [
      line('Emma', 'What did you do last weekend, Jack?'),
      line('Jack', 'On Saturday I visited my grandmother, and on Sunday I went to the park with my friends.'),
      line('Emma', 'That sounds nice! Did you play football?'),
      line('Jack', 'Yes, we played for two hours. Then we had lunch at a small restaurant.'),
      line('Emma', 'What will you do next weekend?'),
      line('Jack', 'I will study English in the morning and watch a film in the evening.'),
    ], [
      Q('Who did Jack visit on Saturday?', ['His grandmother', 'His teacher', 'His friend'], 0),
      Q('How long did they play football?', ['Two hours', 'One hour', 'Three hours'], 0),
      Q('What will Jack do next weekend?', ['Study English and watch a film', 'Go to the beach', 'Visit London'], 0),
    ], 'Past simple: visited, played, had. Future: will study, will watch.'),
    L('A2', 'Listening', 2, 'At the Train Station', [
      line('Anna', 'Excuse me, when does the next train to Oxford leave?'),
      line('Clerk', 'It leaves at ten forty-five, from platform three.'),
      line('Anna', 'How long does the journey take?'),
      line('Clerk', 'About one hour and twenty minutes.'),
      line('Anna', 'Can I buy a return ticket, please?'),
      line('Clerk', 'Yes, that is twenty-four pounds. Would you like a window seat?'),
      line('Anna', 'Yes, please. Thank you!'),
    ], [
      Q('What time does the train leave?', ['10:45', '9:45', '11:45'], 0),
      Q('Which platform?', ['Platform 3', 'Platform 1', 'Platform 5'], 0),
      Q('How much is a return ticket?', ['£24', '£14', '£34'], 0),
    ], 'Travel phrases: "When does the train leave?" and "How long does it take?"'),
  ],
  B1: [
    L('B1', 'Listening', 1, 'A Job Interview Call', [
      line('Ms. Carter', 'Good afternoon, Daniel. Thank you for applying for the teaching position. Can you tell me about yourself?'),
      line('Daniel', 'Good afternoon. I have taught English for six years, in two international schools. I love helping students speak with confidence.'),
      line('Ms. Carter', 'Why do you want to work at our school?'),
      line('Daniel', 'Your school focuses on communication and real-life English, which is exactly how I like to teach.'),
      line('Ms. Carter', 'How do you handle a student who is afraid to speak?'),
      line('Daniel', 'I start with pair work and short, fun tasks, so speaking feels safe. Then I slowly increase the challenge.'),
      line('Ms. Carter', 'Excellent. We will contact you by Friday.'),
    ], [
      Q('How long has Daniel taught?', ['Six years', 'Two years', 'Ten years'], 0),
      Q('Why does he want this school?', ['It focuses on communication', 'It is near his home', 'It pays the most'], 0),
      Q('How does he help shy students?', ['Pair work and short fun tasks', 'Homework only', 'Tests every day'], 0),
    ], 'Interview language: "I have taught… for six years" — present perfect for experience.'),
    L('B1', 'Listening', 2, 'Renting a Flat', [
      line('Liam', 'Hello, I am calling about the flat on Green Street. Is it still available?'),
      line('Agent', 'Yes, it is. It is a two-bedroom flat, on the second floor, with a small balcony.'),
      line('Liam', 'How much is the rent per month?'),
      line('Agent', 'Nine hundred pounds a month, and the deposit is one month’s rent.'),
      line('Liam', 'Is the flat furnished? And is there internet?'),
      line('Agent', 'Yes, it is fully furnished, and fast internet is included.'),
      line('Liam', 'Can I visit it tomorrow at eleven?'),
      line('Agent', 'Of course. I will meet you at the front door.'),
    ], [
      Q('How many bedrooms does the flat have?', ['Two', 'One', 'Three'], 0),
      Q('What is the monthly rent?', ['£900', '£700', '£1,100'], 0),
      Q('When will Liam visit?', ['Tomorrow at 11', 'Today at 5', 'Next Monday'], 0),
    ], 'Housing words: rent, deposit, furnished, balcony, available.'),
  ],
  B2: [
    L('B2', 'Listening', 1, 'A Business Meeting', [
      line('Manager', 'Thank you all for coming. Sales rose by twelve percent last quarter, but our costs also increased.'),
      line('Priya', 'I agree the growth is encouraging, but we should look closely at why delivery costs went up.'),
      line('Manager', 'Good point. Priya, could you prepare a short report by Thursday?'),
      line('Priya', 'Certainly. I will also suggest two ways to reduce the cost without cutting quality.'),
      line('Omar', 'Perhaps we could negotiate a better rate with our main supplier.'),
      line('Manager', 'Let us discuss that on Thursday. Thank you, everyone.'),
    ], [
      Q('Sales rose by how much?', ['12%', '20%', '5%'], 0),
      Q('What will Priya prepare?', ['A short report by Thursday', 'A new advert', 'A budget for next year'], 0),
      Q('What does Omar suggest?', ['Negotiate a better supplier rate', 'Raise prices', 'Hire more staff'], 0),
    ], 'Meeting language: "I agree… but…", "Could you…?", "Perhaps we could…"'),
    L('B2', 'Listening', 2, 'The News Debate', [
      line('Host', 'Welcome back. Tonight we ask: should schools ban mobile phones?'),
      line('Guest 1', 'In my view, phones distract students. Without them, focus improves dramatically.'),
      line('Guest 2', 'I see your point, yet phones are also tools — for research, for safety, for learning apps.'),
      line('Guest 1', 'True, but most students use them for games and social media, not study.'),
      line('Guest 2', 'Then the answer is teaching responsible use, not a total ban.'),
      line('Host', 'A lively debate — thank you both.'),
    ], [
      Q('What is the debate about?', ['Banning phones in schools', 'Longer school days', 'Online exams'], 0),
      Q('What does Guest 2 say phones are?', ['Tools for research and safety', 'A waste of time', 'Too expensive'], 0),
      Q('What is Guest 2’s solution?', ['Teach responsible use', 'Ban them forever', 'Give every student one'], 0),
    ], 'Opinion phrases: "In my view…", "I see your point, yet…", "Then the answer is…"'),
  ],
  C1: [
    L('C1', 'Listening', 1, 'Negotiating a Contract', [
      line('Ms. Reed', 'We value this partnership, and we would like a three-year agreement — but the current price is beyond our budget.'),
      line('Mr. Hall', 'I understand. We could offer a five percent discount for a three-year commitment, and priority support included.'),
      line('Ms. Reed', 'That is a step in the right direction. Could we also revisit the delivery schedule? Late deliveries cost us last year.'),
      line('Mr. Hall', 'Fair enough. We will guarantee delivery within five working days, with a penalty clause if we miss it.'),
      line('Ms. Reed', 'If you put that in writing, I think we have a deal.'),
      line('Mr. Hall', 'Agreed. I will send the revised draft this afternoon.'),
    ], [
      Q('What does Ms. Reed want?', ['A three-year agreement at a lower price', 'A one-year deal', 'Free products'], 0),
      Q('What discount is offered?', ['5%', '10%', '15%'], 0),
      Q('What delivery guarantee is promised?', ['Within 5 working days', 'Within 2 days', 'Within a month'], 0),
    ], 'Negotiation language: "That is a step in the right direction", "Fair enough", "If you put that in writing…"'),
    L('C1', 'Listening', 2, 'An Academic Talk', [
      line('Professor', 'Good evening. Tonight I want to challenge a common assumption: that learning a language is mainly about memorising words.'),
      line('Professor', 'Research suggests otherwise. What matters most is meaningful interaction — using the language to do real things.'),
      line('Professor', 'Learners who speak, even with mistakes, progress far faster than those who only study rules.'),
      line('Professor', 'So my advice is simple: speak early, speak often, and treat every error as data, not failure.'),
    ], [
      Q('What assumption does the professor challenge?', ['Language learning is mainly memorising words', 'Grammar does not matter', 'Children learn faster'], 0),
      Q('What matters most, according to research?', ['Meaningful interaction', 'Perfect pronunciation', 'Long vocabulary lists'], 0),
      Q('How should learners treat errors?', ['As data, not failure', 'As something shameful', 'As a reason to stop'], 0),
    ], 'Academic phrases: "challenge a common assumption", "Research suggests otherwise", "What matters most is…"'),
  ],
};

// ---------- READING ----------
const READING = {
  A1: [
    L('A1', 'Reading', 1, 'My Family', [
      line('Text', 'Hello! My name is Emma. I am nine years old. I live with my family in a small house. My father is a teacher. My mother is a doctor. I have one brother, Sam. Sam is seven. We have a dog, Max. Max is white and brown. We love our dog! Every Sunday, we go to the park. We play and eat ice cream. I love my family.'),
    ], [
      Q('How old is Emma?', ['Nine', 'Seven', 'Ten'], 0),
      Q('What is Emma’s mother?', ['A doctor', 'A teacher', 'A driver'], 0),
      Q('What do they do on Sunday?', ['Go to the park', 'Go to school', 'Watch TV'], 0),
    ], 'Read slowly. Find the numbers and the jobs first.'),
    L('A1', 'Reading', 2, 'A Day at School', [
      line('Text', 'I go to school at eight o’clock. My school is big and beautiful. I like English and art. My teacher is kind. At lunch, I eat rice and chicken. After school, I play football with my friends. Then I do my homework. I go to bed at nine o’clock.'),
    ], [
      Q('What time does school start?', ['8 o’clock', '9 o’clock', '7 o’clock'], 0),
      Q('What does the writer eat at lunch?', ['Rice and chicken', 'Bread and cheese', 'Fish and salad'], 0),
      Q('What does the writer do after school?', ['Play football', 'Watch films', 'Sleep'], 0),
    ], 'Time words help you follow a day: at eight, after school, then.'),
  ],
  A2: [
    L('A2', 'Reading', 1, 'A Trip to the Beach', [
      line('Text', 'Last summer, my family and I went to the beach. We travelled by car. The journey took three hours. The sea was blue and warm. We swam, built sandcastles and ate fresh fish. In the evening, we watched the sunset. It was the best holiday of my life!'),
    ], [
      Q('How did they travel?', ['By car', 'By train', 'By plane'], 0),
      Q('How long was the journey?', ['Three hours', 'Two hours', 'Five hours'], 0),
      Q('What did they do in the evening?', ['Watched the sunset', 'Went shopping', 'Played tennis'], 0),
    ], 'Past simple verbs: went, travelled, took, swam, watched.'),
    L('A2', 'Reading', 2, 'The Little Library', [
      line('Text', 'There is a little library on my street. It opens at nine in the morning. People can borrow books for two weeks. I borrow a book every Friday. Last week I read a story about a brave girl who travelled the world. I want to travel the world one day too!'),
    ], [
      Q('How long can people borrow books?', ['Two weeks', 'One week', 'One month'], 0),
      Q('When does the writer borrow a book?', ['Every Friday', 'Every Monday', 'Every day'], 0),
      Q('What was the story about?', ['A brave girl who travelled the world', 'A dog', 'A school'], 0),
    ], 'Look for time words: every Friday, last week, one day.'),
  ],
  B1: [
    L('B1', 'Reading', 1, 'Why I Love Cooking', [
      line('Text', 'Cooking is my favourite hobby. I started when I was twelve, helping my grandmother in her small kitchen. She taught me that good food needs time and love. Now I cook for my family every weekend. My best dish is chicken curry with rice. My friends say it is delicious — and they always ask for the recipe! Cooking makes me happy because I can share something I made with people I love.'),
    ], [
      Q('When did the writer start cooking?', ['At twelve', 'At twenty', 'At five'], 0),
      Q('Who taught the writer to cook?', ['His/Her grandmother', 'His/Her mother', 'A chef'], 0),
      Q('What is the writer’s best dish?', ['Chicken curry with rice', 'Pasta', 'Fish soup'], 0),
    ], 'Notice the reason words: because, so, and — they explain why.'),
    L('B1', 'Reading', 2, 'A City by Bike', [
      line('Text', 'More and more people in my city are riding bikes to work. It is cheaper than driving, and it is good for your health. The city has built new bike lanes, and now the roads feel safer. Of course, cycling in the rain is not fun — but most cyclists say they would never go back to the car. I ride my bike every day, and I arrive at work feeling awake and happy.'),
    ], [
      Q('Why do people ride bikes?', ['Cheaper and healthy', 'Faster than trains', 'No traffic lights'], 0),
      Q('What has the city built?', ['New bike lanes', 'New car parks', 'New bridges'], 0),
      Q('How does the writer feel after cycling?', ['Awake and happy', 'Tired and angry', 'Bored'], 0),
    ], 'Opinion texts: look for "more and more", "of course", "most cyclists say".'),
  ],
  B2: [
    L('B2', 'Reading', 1, 'The Power of Habits', [
      line('Text', 'We often think big changes need big actions, but research on habits tells a different story. Small actions, repeated daily, reshape who we are. A person who reads ten pages a day finishes more than ten books a year. A person who walks for twenty minutes after lunch improves both mood and memory. The secret is not motivation — it is design. Make the good habit easy, make it visible, and never miss twice.'),
    ], [
      Q('What do small daily actions do?', ['Reshape who we are', 'Waste time', 'Need motivation'], 0),
      Q('How many books can ten pages a day finish?', ['More than ten a year', 'Two a year', 'Fifty a year'], 0),
      Q('What is the secret, according to the text?', ['Design, not motivation', 'Willpower only', 'Expensive tools'], 0),
    ], 'Key idea: small + repeated = big change. Find the examples that prove it.'),
    L('B2', 'Reading', 2, 'Working From Home', [
      line('Text', 'Working from home has clear advantages: no commute, flexible hours, and a quieter space to concentrate. Yet it also has hidden costs. Many remote workers report feeling isolated, and the line between work and home can disappear. The most successful remote workers, studies suggest, keep a fixed routine, a dedicated workspace, and regular contact with colleagues. Freedom, it turns out, works best with structure.'),
    ], [
      Q('What is one advantage of working from home?', ['No commute', 'Free lunch', 'More meetings'], 0),
      Q('What hidden cost is mentioned?', ['Feeling isolated', 'Loud offices', 'Long hours in traffic'], 0),
      Q('What helps remote workers succeed?', ['A fixed routine and regular contact', 'Working at night', 'No schedule at all'], 0),
    ], 'Contrast words: yet, also, however — they signal the other side of the argument.'),
  ],
  C1: [
    L('C1', 'Reading', 1, 'The Attention Economy', [
      line('Text', 'In the attention economy, your focus is the product. Platforms are engineered — with notifications, infinite scroll, and variable rewards — to keep you engaged for as long as possible. The cost is rarely obvious: fragmented attention, shallower reading, and a diminished capacity for deep work. Reclaiming attention is therefore not a matter of willpower alone. It requires deliberate design: turning off notifications, choosing single-tasking over multi-tasking, and scheduling time for work that demands sustained thought.'),
    ], [
      Q('What is the product in the attention economy?', ['Your focus', 'Your money', 'Your data only'], 0),
      Q('What is one hidden cost?', ['Fragmented attention', 'Better memory', 'More free time'], 0),
      Q('What does reclaiming attention require?', ['Deliberate design', 'Willpower alone', 'A new phone'], 0),
    ], 'Academic vocabulary: engineered, fragmented, diminished, deliberate.'),
    L('C1', 'Reading', 2, 'Why Cities Need Trees', [
      line('Text', 'Urban trees are often treated as decoration, yet their value is measurable and substantial. A mature tree can cool the surrounding air by several degrees, absorb thousands of litres of stormwater each year, and filter pollutants that would otherwise reach our lungs. Beyond the numbers, trees change how a street feels: people walk more slowly, talk more, and report feeling safer. Investing in urban forests, in short, is not beautification — it is public health policy.'),
    ], [
      Q('How are urban trees often treated?', ['As decoration', 'As a danger', 'As expensive'], 0),
      Q('What can a mature tree do?', ['Cool the air and absorb stormwater', 'Grow fruit only', 'Block all sunlight'], 0),
      Q('What is the writer’s conclusion?', ['Tree planting is public health policy', 'Trees are too costly', 'Cities need fewer trees'], 0),
    ], 'Argument structure: claim → evidence → conclusion ("in short").'),
  ],
};

// ---------- PRONUNCIATION ----------
const PRON = {
  A1: [
    L('A1', 'Pronunciation', 1, 'Sounds: th and t', [
      line('Reham', 'Say these words slowly: think, thank, three. Your tongue goes between your teeth for "th". Now try: tin, ten, tea. Feel the difference?'),
      line('Practice', 'Repeat after Reham: "I think three things. Thank you, Tom."'),
    ], [
      Q('Which sound needs the tongue between the teeth?', ['th', 't', 's'], 0),
      Q('Which word starts with "th"?', ['Think', 'Tin', 'Tea'], 0),
    ], 'th = tongue between teeth. t = tongue behind teeth.'),
    L('A1', 'Pronunciation', 2, 'Say Hello Clearly', [
      line('Reham', 'Repeat: "Hello, my name is Ana. Nice to meet you." Say each word slowly and clearly. Stress the important words: HELLO, NAME, NICE.'),
      line('Practice', '"Hello. My name is Ana. I am from Spain. Nice to meet you!"'),
    ], [
      Q('Which words should you stress?', ['Hello, name, nice', 'My, is, to', 'The, a, an'], 0),
      Q('How should you speak?', ['Slowly and clearly', 'Very fast', 'Very quietly'], 0),
    ], 'Stress content words, not little words like "my" and "is".'),
  ],
  A2: [
    L('A2', 'Pronunciation', 1, 'Past -ed Endings', [
      line('Reham', 'The ending -ed has three sounds: /t/ in "watched", /d/ in "played", /ɪd/ in "wanted". Listen and repeat: watched, played, wanted, visited, cooked, lived.'),
      line('Practice', '"Yesterday I watched a film, played football and visited my friend."'),
    ], [
      Q('Which word ends with the /ɪd/ sound?', ['Wanted', 'Watched', 'Played'], 0),
      Q('Which word ends with /t/?', ['Watched', 'Lived', 'Wanted'], 0),
    ], '/t/ after voiceless sounds, /d/ after voiced, /ɪd/ after t or d.'),
    L('A2', 'Pronunciation', 2, 'Word Stress', [
      line('Reham', 'In English, one syllable is stronger: PHOtograph, phoTOgraphy, photoGRAphic. Repeat: "I took a PHOtograph. I love phoTOgraphy."'),
      line('Practice', '"A beautiful PHOtograph of my family."'),
    ], [
      Q('Which syllable is stressed in "photograph"?', ['The first', 'The second', 'The third'], 0),
      Q('Which word is stressed differently?', ['Photography', 'Photograph', 'Photo'], 0),
    ], 'Stress moves when the word grows — listen for the strong beat.'),
  ],
  B1: [
    L('B1', 'Pronunciation', 1, 'Intonation: Questions', [
      line('Reham', 'Yes/no questions go UP at the end: "Are you ready?" Wh-questions go DOWN: "Where are you going?" Repeat both and feel your voice rise and fall.'),
      line('Practice', '"Are you coming? Where are you going? What time is it?"'),
    ], [
      Q('Yes/no questions usually…', ['Rise at the end', 'Fall at the end', 'Stay flat'], 0),
      Q('Wh-questions usually…', ['Fall at the end', 'Rise at the end', 'Stop early'], 0),
    ], 'Rise = yes/no. Fall = wh-questions.'),
    L('B1', 'Pronunciation', 2, 'Connected Speech', [
      line('Reham', 'Native speakers link words: "What do you want?" sounds like "Whaddaya want?" Try: "I am going to" → "I\'m gonna". "Do you want to?" → "D\'you wanna?"'),
      line('Practice', '"What do you want to do today? I am going to the market."'),
    ], [
      Q('"What do you" often sounds like…', ['Whaddaya', 'Wata do', 'What-to'], 0),
      Q('Connected speech means words…', ['Link together', 'Stop completely', 'Get louder'], 0),
    ], 'Linking is natural — do not pronounce every word separately.'),
  ],
  B2: [
    L('B2', 'Pronunciation', 1, 'Schwa: the Lazy Vowel', [
      line('Reham', 'The most common sound in English is the schwa /ə/ — a soft "uh" in unstressed syllables: "about", "banana", "teacher", "support". Repeat: "aBAna-na, teaCHER, supPORT."'),
      line('Practice', '"The teacher about the banana is a supporter of the about." — now say it naturally!'),
    ], [
      Q('The schwa is…', ['A soft "uh" in unstressed syllables', 'A loud "ah"', 'A silent letter'], 0),
      Q('Which word has a schwa?', ['Teacher', 'Cat', 'Book'], 0),
    ], 'Unstressed vowels relax into /ə/ — that is why English sounds smooth.'),
    L('B2', 'Pronunciation', 2, 'Sentence Stress & Rhythm', [
      line('Reham', 'English is stress-timed: stressed words come at a steady beat. "I WANT to GO to the SHOP" — the small words shrink. Repeat: "I\'m GOing to the MARket to BUY some BREAD."'),
      line('Practice', '"She WORKS in a big OFfice in the CENtre of the CIty."'),
    ], [
      Q('In English rhythm, which words get the beat?', ['Stressed content words', 'Every word equally', 'Only verbs'], 0),
      Q('Small words like "to" and "the"…', ['Shrink and weaken', 'Get louder', 'Disappear'], 0),
    ], 'Beat the content words; shrink the grammar words.'),
  ],
  C1: [
    L('C1', 'Pronunciation', 1, 'Subtle Contrasts', [
      line('Reham', 'Advanced speakers control small contrasts: "ship" vs "sheep", "full" vs "fool", "bet" vs "bat". Repeat slowly, then faster: "The sheep on the ship. The fool is full. I bet on the bat."'),
      line('Practice', '"A sheep on a ship, a fool who is full, a bet on a bat."'),
    ], [
      Q('"Ship" and "sheep" differ in…', ['Vowel length', 'First letter', 'Last letter'], 0),
      Q('Which pair is a minimal pair?', ['Full / fool', 'Cat / dog', 'Run / jump'], 0),
    ], 'Long vowels stretch; short vowels stay quick.'),
    L('C1', 'Pronunciation', 2, 'Persuasive Delivery', [
      line('Reham', 'Persuasion lives in your voice: pause before the key point… slow down for emphasis… and let your voice fall on the final word. Repeat: "And that… is why this matters."'),
      line('Practice', '"We have a choice. We can wait — or we can act. Today."'),
    ], [
      Q('A pause before the key point…', ['Adds emphasis', 'Shows confusion', 'Wastes time'], 0),
      Q('Persuasive speakers usually…', ['Slow down for emphasis', 'Speak as fast as possible', 'Never pause'], 0),
    ], 'Pause, slow down, land the last word.'),
  ],
};

// ---------- GRAMMAR ----------
const GRAMMAR = {
  A1: [
    L('A1', 'Grammar', 1, 'To Be: am / is / are', [
      line('Reham', 'I am a student. You are my friend. He is a teacher. She is a doctor. We are happy. They are at home. Use "am" with I, "is" with he/she/it, "are" with you/we/they.'),
      line('Practice', '"I am happy. She is my sister. They are in the park."'),
    ], [
      Q('Choose: She ___ a doctor.', ['is', 'am', 'are'], 0),
      Q('Choose: They ___ at home.', ['are', 'is', 'am'], 0),
      Q('Choose: I ___ a student.', ['am', 'is', 'are'], 0),
    ], 'am → I. is → he/she/it. are → you/we/they.'),
    L('A1', 'Grammar', 2, 'Present Simple: likes & routines', [
      line('Reham', 'I like tea. She likes coffee. He plays football. We watch films. Add -s for he/she/it: he likes, she plays. Use "do" for questions: Do you like tea? Does she like coffee?'),
      line('Practice', '"He likes apples. She watches TV. Do you like music?"'),
    ], [
      Q('Choose: He ___ football.', ['plays', 'play', 'playing'], 0),
      Q('Choose: ___ she like coffee?', ['Does', 'Do', 'Is'], 0),
      Q('Choose: They ___ films.', ['watch', 'watches', 'watching'], 0),
    ], 'He/she/it + verb-s. Questions with do/does.'),
  ],
  A2: [
    L('A2', 'Grammar', 1, 'Past Simple', [
      line('Reham', 'Yesterday I watched a film. She visited her friend. We played football. Regular verbs add -ed: watch → watched. Irregular verbs change: go → went, eat → ate, see → saw.'),
      line('Practice', '"I went to school. She ate lunch. We saw a film."'),
    ], [
      Q('Past of "go"?', ['went', 'goed', 'gone'], 0),
      Q('Choose: Yesterday she ___ a film.', ['watched', 'watch', 'watches'], 0),
      Q('Past of "eat"?', ['ate', 'eated', 'eaten'], 0),
    ], 'Regular: +ed. Irregular: learn the list — go/went, eat/ate, see/saw.'),
    L('A2', 'Grammar', 2, 'Comparatives', [
      line('Reham', 'This book is bigger than that book. She is taller than me. This film is more interesting than that one. Short words add -er; long words use "more".'),
      line('Practice', '"My house is bigger than yours. English is more useful than French for me."'),
    ], [
      Q('Choose: This book is ___ than that one.', ['bigger', 'big', 'biggest'], 0),
      Q('Choose: This film is ___ interesting.', ['more', 'most', 'much'], 0),
    ], 'Short adjective + -er than. Long adjective + more … than.'),
  ],
  B1: [
    L('B1', 'Grammar', 1, 'Present Perfect', [
      line('Reham', 'I have lived here for five years. She has just finished her homework. Have you ever been to London? Use have/has + past participle for experience and unfinished time.'),
      line('Practice', '"I have visited Paris. Have you ever tried sushi? She has worked here since 2020."'),
    ], [
      Q('Choose: I ___ lived here for five years.', ['have', 'has', 'had'], 0),
      Q('Choose: She ___ just finished.', ['has', 'have', 'is'], 0),
      Q('Choose: Have you ___ been to London?', ['ever', 'never', 'yet'], 0),
    ], 'have/has + past participle. for = duration, since = start point.'),
    L('B1', 'Grammar', 2, 'First Conditional', [
      line('Reham', 'If it rains, we will stay at home. If you study hard, you will pass the exam. Form: If + present simple, will + verb.'),
      line('Practice', '"If I have time, I will call you. If you practise, you will improve."'),
    ], [
      Q('Choose: If it rains, we ___ stay at home.', ['will', 'would', 'shall'], 0),
      Q('Choose: If you study hard, you ___ pass.', ['will', 'would', 'did'], 0),
    ], 'If + present, will + base verb = real future possibility.'),
  ],
  B2: [
    L('B2', 'Grammar', 1, 'Second Conditional', [
      line('Reham', 'If I had more time, I would travel the world. If I were you, I would practise every day. Form: If + past simple, would + verb — for imaginary situations.'),
      line('Practice', '"If I spoke French, I would live in Paris. If I were rich, I would open a school."'),
    ], [
      Q('Choose: If I had more time, I ___ travel.', ['would', 'will', 'can'], 0),
      Q('Choose: If I ___ you, I would practise daily.', ['were', 'was', 'am'], 0),
    ], 'If + past simple, would + verb = imaginary present.'),
    L('B2', 'Grammar', 2, 'Reported Speech', [
      line('Reham', '"I am tired," she said → She said she was tired. "I will come," he said → He said he would come. The verb moves one step back in time.'),
      line('Practice', '"She said she was happy. He said he would call tomorrow."'),
    ], [
      Q('Direct: "I am happy." Reported:', ['She said she was happy.', 'She said she is happy.', 'She said she will be happy.'], 0),
      Q('"I will come" becomes…', ['He said he would come.', 'He said he will come.', 'He said he comes.'], 0),
    ], 'Backshift: am → was, will → would, present → past.'),
  ],
  C1: [
    L('C1', 'Grammar', 1, 'Mixed Conditionals', [
      line('Reham', 'If I had studied harder, I would be a doctor now. Past condition, present result. If I were more organised, I would have finished yesterday. Present condition, past result.'),
      line('Practice', '"If she had saved money, she would own a house now."'),
    ], [
      Q('If I had studied harder, I ___ be a doctor now.', ['would', 'will', 'would have'], 0),
      Q('Mixed conditionals mix…', ['A past condition with a present result', 'Two present tenses', 'Two futures'], 0),
    ], 'Past perfect + would + base = past condition, present result.'),
    L('C1', 'Grammar', 2, 'Inversion for Emphasis', [
      line('Reham', 'Never have I seen such beauty. Only then did I understand. Rarely do we stop to think. Inversion after negative adverbs sounds formal and powerful.'),
      line('Practice', '"Never have I worked so hard. Only now do I see the truth."'),
    ], [
      Q('Choose: Never ___ I seen such beauty.', ['have', 'did', 'had'], 0),
      Q('Inversion is used for…', ['Emphasis in formal English', 'Questions only', 'Informal chat'], 0),
    ], 'Negative adverb + auxiliary + subject + verb.'),
  ],
};

// ---------- PHONICS A–Z ----------
export const PHONICS = [
  { letter: 'A', sound: 'a as in apple', word: 'apple', sentence: 'An apple a day keeps the doctor away.' },
  { letter: 'B', sound: 'b as in ball', word: 'ball', sentence: 'The ball is big and blue.' },
  { letter: 'C', sound: 'k as in cat', word: 'cat', sentence: 'The cat sits on the mat.' },
  { letter: 'D', sound: 'd as in dog', word: 'dog', sentence: 'The dog runs in the park.' },
  { letter: 'E', sound: 'e as in egg', word: 'egg', sentence: 'I eat an egg for breakfast.' },
  { letter: 'F', sound: 'f as in fish', word: 'fish', sentence: 'The fish swims in the sea.' },
  { letter: 'G', sound: 'g as in goat', word: 'goat', sentence: 'The goat eats green grass.' },
  { letter: 'H', sound: 'h as in hat', word: 'hat', sentence: 'I wear a hat in the sun.' },
  { letter: 'I', sound: 'i as in igloo', word: 'igloo', sentence: 'An igloo is made of ice.' },
  { letter: 'J', sound: 'j as in juice', word: 'juice', sentence: 'I drink orange juice.' },
  { letter: 'K', sound: 'k as in kite', word: 'kite', sentence: 'The kite flies in the sky.' },
  { letter: 'L', sound: 'l as in lion', word: 'lion', sentence: 'The lion is the king of animals.' },
  { letter: 'M', sound: 'm as in moon', word: 'moon', sentence: 'The moon shines at night.' },
  { letter: 'N', sound: 'n as in nest', word: 'nest', sentence: 'The bird builds a nest.' },
  { letter: 'O', sound: 'o as in orange', word: 'orange', sentence: 'An orange is sweet and juicy.' },
  { letter: 'P', sound: 'p as in pen', word: 'pen', sentence: 'I write with a pen.' },
  { letter: 'Q', sound: 'kw as in queen', word: 'queen', sentence: 'The queen wears a crown.' },
  { letter: 'R', sound: 'r as in rabbit', word: 'rabbit', sentence: 'The rabbit hops in the garden.' },
  { letter: 'S', sound: 's as in sun', word: 'sun', sentence: 'The sun is hot and bright.' },
  { letter: 'T', sound: 't as in tiger', word: 'tiger', sentence: 'The tiger is strong and fast.' },
  { letter: 'U', sound: 'u as in umbrella', word: 'umbrella', sentence: 'I use an umbrella in the rain.' },
  { letter: 'V', sound: 'v as in van', word: 'van', sentence: 'The van brings vegetables.' },
  { letter: 'W', sound: 'w as in water', word: 'water', sentence: 'Water is good for you.' },
  { letter: 'X', sound: 'ks as in box', word: 'box', sentence: 'The box is full of toys.' },
  { letter: 'Y', sound: 'y as in yellow', word: 'yellow', sentence: 'The sun is yellow.' },
  { letter: 'Z', sound: 'z as in zebra', word: 'zebra', sentence: 'The zebra has black and white stripes.' },
];

// ---------- REAL LIFE situations (4 per level) ----------
export const SITUATIONS = {
  A1: [
    { title: 'At a Café', lines: [line('You', 'Hello! A coffee, please.'), line('Waiter', 'Small or large?'), line('You', 'Small, please. With milk.'), line('Waiter', 'Three dollars, please.'), line('You', 'Here you are. Thank you!')], task: 'Order a drink and a cake. Ask the price.' },
    { title: 'At the Airport', lines: [line('You', 'Excuse me, where is gate five?'), line('Staff', 'Go straight, then turn left.'), line('You', 'Thank you. What time is boarding?'), line('Staff', 'At ten thirty.'), line('You', 'Thank you very much!')], task: 'Ask where the gate is and when boarding starts.' },
    { title: 'Meeting a New Friend', lines: [line('You', 'Hi! I am Alex. What is your name?'), line('Friend', 'I am Sara. Nice to meet you.'), line('You', 'Nice to meet you too. Where are you from?'), line('Friend', 'I am from Egypt.'), line('You', 'Great! I am from Brazil.')], task: 'Introduce yourself and ask three questions about your new friend.' },
    { title: 'Shopping', lines: [line('You', 'How much is this T-shirt?'), line('Shop', 'Twenty dollars.'), line('You', 'Do you have it in blue?'), line('Shop', 'Yes, in small and medium.'), line('You', 'I will take the medium, please.')], task: 'Buy a T-shirt: ask the price, the colour and the size.' },
  ],
  A2: [
    { title: 'At the Hotel', lines: [line('You', 'Hello, I have a reservation for two nights.'), line('Reception', 'Your name, please?'), line('You', 'Alex Brown.'), line('Reception', 'Room 204, on the second floor. Breakfast is from seven to ten.'), line('You', 'Thank you! Where is the lift?')], task: 'Check in, ask about breakfast and the lift.' },
    { title: 'Asking Directions', lines: [line('You', 'Excuse me, how do I get to the museum?'), line('Local', 'Go straight, turn right at the bank. It is on your left.'), line('You', 'Is it far?'), line('Local', 'About ten minutes on foot.'), line('You', 'Thank you very much!')], task: 'Ask for directions to the museum and the station.' },
    { title: 'At the Doctor', lines: [line('You', 'Good morning, doctor. I have a headache.'), line('Doctor', 'Since when?'), line('You', 'Since yesterday.'), line('Doctor', 'Take this medicine twice a day and rest.'), line('You', 'Thank you, doctor.')], task: 'Describe a health problem and understand the advice.' },
    { title: 'Calling a Friend', lines: [line('You', 'Hi Sara! Are you free on Saturday?'), line('Sara', 'Yes! What is the plan?'), line('You', 'Let us go to the cinema at six.'), line('Sara', 'Great idea! See you there.'), line('You', 'See you!')], task: 'Invite a friend to the cinema and agree a time.' },
  ],
  B1: [
    { title: 'Job Interview Prep', lines: [line('Interviewer', 'Tell me about yourself.'), line('You', 'I have worked as a teacher for four years, and I love helping students speak.'), line('Interviewer', 'What is your greatest strength?'), line('You', 'I am patient, organised, and I explain things clearly.'), line('Interviewer', 'Why should we hire you?'), line('You', 'Because I bring energy, experience, and a love of teaching.')], task: 'Answer "Tell me about yourself" in 4–5 sentences.' },
    { title: 'At the Doctor', lines: [line('You', 'I have had a sore throat for three days.'), line('Doctor', 'Do you have a fever?'), line('You', 'A little, in the evening.'), line('Doctor', 'Drink warm tea, rest, and take this medicine.'), line('You', 'Should I come back next week?'), line('Doctor', 'Only if it gets worse.')], task: 'Explain symptoms and ask what to do next.' },
    { title: 'Renting a Flat', lines: [line('You', 'Is the flat still available?'), line('Agent', 'Yes, it is a two-bedroom flat with a balcony.'), line('You', 'How much is the rent, and what is included?'), line('Agent', 'Nine hundred a month, internet included.'), line('You', 'Can I visit tomorrow at eleven?')], task: 'Ask about rent, deposit, furniture and a viewing.' },
    { title: 'A Business Meeting', lines: [line('You', 'Thank you all for coming. Sales rose by twelve percent.'), line('Colleague', 'That is great news! What about costs?'), line('You', 'Costs also rose, so we need a plan.'), line('Colleague', 'I suggest we negotiate with our supplier.'), line('You', 'Good idea. Let us discuss it on Thursday.')], task: 'Present one good result and one problem, then suggest a next step.' },
  ],
  B2: [
    { title: 'Giving a Presentation', lines: [line('You', 'Good morning. Today I will talk about our new project.'), line('Audience', 'Sounds interesting!'), line('You', 'First, the results. Then, the plan for next month.'), line('Audience', 'Could you explain the second point?'), line('You', 'Of course. In short, we will launch in June.')], task: 'Open a presentation, outline two points, and answer a question.' },
    { title: 'Complaining Politely', lines: [line('You', 'Excuse me, I am afraid the room is not clean.'), line('Reception', 'I am very sorry. Let me check.'), line('You', 'Also, the air conditioning does not work.'), line('Reception', 'I apologise. We will move you to another room.'), line('You', 'Thank you, I appreciate it.')], task: 'Make two polite complaints and accept a solution.' },
    { title: 'A Team Discussion', lines: [line('You', 'I think we should focus on quality, not speed.'), line('Colleague', 'I see your point, but the deadline is Friday.'), line('You', 'True — so let us split the work between two teams.'), line('Colleague', 'That could work. Who does what?'), line('You', 'I will take the report, you take the design.')], task: 'Disagree politely and propose a compromise.' },
    { title: 'At the Bank', lines: [line('You', 'I would like to open an account, please.'), line('Clerk', 'Certainly. May I see your passport?'), line('You', 'Here it is. What documents do I need?'), line('Clerk', 'Just your passport and proof of address.'), line('You', 'How long does it take?'), line('Clerk', 'About twenty minutes.')], task: 'Open a bank account and ask what you need.' },
  ],
  C1: [
    { title: 'Negotiating a Contract', lines: [line('You', 'We value this partnership, but the price is beyond our budget.'), line('Partner', 'We could offer a five percent discount for three years.'), line('You', 'That helps. Could we also guarantee delivery in five days?'), line('Partner', 'We can do that, with a penalty clause if we miss it.'), line('You', 'If you put that in writing, we have a deal.')], task: 'Negotiate price and delivery, then close the deal.' },
    { title: 'Academic Debate', lines: [line('You', 'I would argue that technology improves learning — when used well.'), line('Opponent', 'But it also distracts students.'), line('You', 'That is a fair point. However, the evidence shows guided use raises results.'), line('Opponent', 'What evidence?'), line('You', 'A 2023 study of 2,000 students found a clear improvement.')], task: 'Defend a position with an argument and evidence.' },
    { title: 'A Difficult Conversation at Work', lines: [line('You', 'Thank you for meeting me. I want to discuss my role honestly.'), line('Manager', 'Of course. Please, go ahead.'), line('You', 'I have taken on extra work, and I would like to review my responsibilities.'), line('Manager', 'I appreciate you raising this. Let us look at it together.'), line('You', 'Thank you. I want a solution that works for us both.')], task: 'Raise a sensitive work issue calmly and constructively.' },
    { title: 'Speaking at a Conference', lines: [line('You', 'Good afternoon, everyone. Thank you for the kind introduction.'), line('Audience', 'Welcome!'), line('You', 'My talk today has three parts: the problem, the research, and the solution.'), line('Audience', 'Could you give an example?'), line('You', 'Certainly — let me share a story from our school.')], task: 'Open a conference talk and handle a question from the audience.' },
  ],
};

// Build the full lesson catalogue: 5 levels x 6 skills x 2 lessons.
function buildLessons() {
  const out = [];
  for (const level of LEVELS) {
    out.push(...LISTENING[level], ...READING[level], ...PRON[level], ...GRAMMAR[level]);
    // Phonics: two lessons per level (letters split across the level)
    const letters = PHONICS.map((p) => p.letter).join(', ');
    out.push(L(level, 'Phonics', 1, `Phonics A–M: Letter Sounds`, [
      line('Reham', `Today we learn the first letters: ${PHONICS.slice(0, 13).map((p) => `${p.letter} as in ${p.word}`).join(', ')}. Listen and repeat each one!`),
      line('Practice', PHONICS.slice(0, 13).map((p) => `${p.letter} — ${p.word}. ${p.sentence}`).join(' ')),
    ], [
      Q('A is for…', ['apple', 'ball', 'cat'], 0),
      Q('F is for…', ['fish', 'frog', 'fan'], 0),
      Q('M is for…', ['moon', 'milk', 'mouse'], 0),
    ], 'Say the letter, then the word: "A — apple".'));
    out.push(L(level, 'Phonics', 2, `Phonics N–Z: Letter Sounds`, [
      line('Reham', `Now the second half: ${PHONICS.slice(13).map((p) => `${p.letter} as in ${p.word}`).join(', ')}. Listen and repeat!`),
      line('Practice', PHONICS.slice(13).map((p) => `${p.letter} — ${p.word}. ${p.sentence}`).join(' ')),
    ], [
      Q('S is for…', ['sun', 'sand', 'sea'], 0),
      Q('Z is for…', ['zebra', 'zoo', 'zip'], 0),
      Q('X is for…', ['box', 'fox', 'six'], 0),
    ], 'Practise the tricky ones: Q (kw), X (ks), Z (z).'));
    // Real Life: 4 situations, delivered as 2 lessons of 2 situations each
    const sits = SITUATIONS[level];
    out.push(L(level, 'Real Life', 1, `${sits[0].title} & ${sits[1].title}`, [
      ...sits[0].lines, line('Reham', `Your task: ${sits[0].task}`),
      ...sits[1].lines, line('Reham', `Your task: ${sits[1].task}`),
    ], [
      Q(`In "${sits[0].title}", what is your first line about?`, ['Starting the conversation politely', 'Saying goodbye', 'Asking for money'], 0),
      Q(`In "${sits[1].title}", what should you do?`, [sits[1].task, 'Stay silent', 'Walk away'], 0),
    ], 'Role-play out loud — speaking is the skill, not just reading.'));
    out.push(L(level, 'Real Life', 2, `${sits[2].title} & ${sits[3].title}`, [
      ...sits[2].lines, line('Reham', `Your task: ${sits[2].task}`),
      ...sits[3].lines, line('Reham', `Your task: ${sits[3].task}`),
    ], [
      Q(`In "${sits[2].title}", what is the key skill?`, ['Speaking politely and clearly', 'Writing fast', 'Listening only'], 0),
      Q(`In "${sits[3].title}", what should you do?`, [sits[3].task, 'Stay silent', 'Walk away'], 0),
    ], 'Try the same situation with different words — make it your own.'));
  }
  return out;
}

export const LESSONS = [...buildLessons(), ...NEW_LESSONS];

// Imported conversation scenarios (Batch 1 + Batch 2), grouped by level.
// Same shape as SITUATIONS entries: { id, level, title, lines, task }.
export const CONVERSATIONS = {};
for (const lv of LEVELS) CONVERSATIONS[lv] = NEW_CONVERSATIONS.filter((c) => c.level === lv);
export const ALL_CONVERSATIONS = NEW_CONVERSATIONS;

export function lessonsFor(level, skill) {
  return LESSONS.filter((l) => l.level === level && l.skill === skill);
}

// ---------- MIA COACH: 25 questions, 5 per level ----------
export const COACH_QUESTIONS = {
  A1: [
    { q: 'What is your name, and where are you from?', model: 'My name is Alex, and I am from Brazil. I live in São Paulo with my family.', tip: 'Answer in two short sentences: name + where you are from.' },
    { q: 'What do you like to do in your free time?', model: 'In my free time, I like to read books and play football with my friends.', tip: 'Use "I like to…" + a verb. Add "with my friends" for detail.' },
    { q: 'Tell me about your family.', model: 'I have a small family. My father is a teacher and my mother is a doctor. I have one brother, Sam.', tip: 'Say how many people, then one sentence about each.' },
    { q: 'What did you eat for breakfast today?', model: 'Today I ate bread and eggs for breakfast, and I drank orange juice.', tip: 'Past simple: "I ate…", "I drank…".' },
    { q: 'What is your favourite colour, and why?', model: 'My favourite colour is blue because it is calm and it reminds me of the sea.', tip: 'Give a reason with "because".' },
  ],
  A2: [
    { q: 'What did you do last weekend?', model: 'Last weekend, I visited my grandmother on Saturday and went to the park with my friends on Sunday.', tip: 'Use past simple and time words: last weekend, on Saturday.' },
    { q: 'Describe your best friend.', model: 'My best friend is Sara. She is kind and funny, and she always helps me when I have a problem.', tip: 'Describe character (kind, funny) + an example.' },
    { q: 'What will you do next year?', model: 'Next year, I will study English every day, and I hope to travel to London.', tip: '"I will…" for plans, "I hope to…" for dreams.' },
    { q: 'Tell me about your school or your job.', model: 'I work in a small office in Cairo. My job is interesting, but sometimes it is very busy.', tip: 'Where + what + one good thing + one difficult thing.' },
    { q: 'What is the best film you have ever seen?', model: 'The best film I have ever seen is a story about a teacher. It was funny and it taught me a lot.', tip: 'Present perfect: "I have ever seen…". Say why you liked it.' },
  ],
  B1: [
    { q: 'If you could live anywhere in the world, where would you live and why?', model: 'If I could live anywhere, I would live in London, because I love the culture, the museums, and the chance to practise English every day.', tip: 'Second conditional: "If I could…, I would…".' },
    { q: 'What are the advantages and disadvantages of learning English online?', model: 'Learning online is flexible and cheap, but it can be lonely, and it is easy to lose motivation without a teacher.', tip: 'Balance both sides: "On the one hand…, on the other hand…".' },
    { q: 'Describe a difficult situation you handled well.', model: 'Once, at work, a customer was very angry. I listened calmly, apologised, and solved the problem. He left happy.', tip: 'Tell a story: situation → action → result.' },
    { q: 'Do you think children should learn a second language at school? Why?', model: 'Yes, I think they should, because young children learn languages easily, and it opens doors for their future.', tip: 'Give your opinion + two reasons.' },
    { q: 'What is your dream job, and what steps will you take to get it?', model: 'My dream job is to be an English teacher at an international school. I will finish my course, practise speaking daily, and apply next year.', tip: 'Dream + concrete steps + a time.' },
  ],
  B2: [
    { q: 'Some people say social media does more harm than good. Do you agree?', model: 'I partly agree. Social media connects people, but it can also waste time and damage self-esteem. The key is how we use it.', tip: 'Show a balanced view: "I partly agree… The key is…".' },
    { q: 'Describe a book or film that changed the way you think.', model: 'A book about habits changed how I think. It taught me that small daily actions matter more than big plans, and I now read ten pages every morning.', tip: 'What it was + what it taught you + what you do now.' },
    { q: 'How has technology changed education in your country?', model: 'Technology has changed education a lot. Students now use apps and videos, and many classes are online. However, not every school has good internet, so the change is unequal.', tip: 'Change + example + a problem or limit.' },
    { q: 'What would you do if you were the head of your school or company?', model: 'If I were the head, I would focus on people first: better training, clear goals, and regular feedback. I would also listen more to the team.', tip: 'Second conditional + three clear actions.' },
    { q: 'Is it better to work in a team or alone? Give reasons.', model: 'It depends on the task. Teams bring different ideas, but working alone is faster for focused work. I prefer a mix: plan together, then work alone.', tip: 'Avoid a simple answer — "It depends…" is strong.' },
  ],
  C1: [
    { q: 'To what extent should governments regulate artificial intelligence?', model: 'Governments should regulate AI, but carefully. Over-regulation could slow innovation, while no regulation risks misuse. The balance is transparency and clear rules for high-risk uses.', tip: 'Weigh both sides, then take a clear position.' },
    { q: 'Discuss the statement: "Money cannot buy happiness."', model: 'Money cannot buy happiness directly, but it can buy security, health care, and time — all of which support happiness. Beyond a certain point, however, extra income adds little.', tip: 'Qualify the claim: "directly… but… beyond a certain point…".' },
    { q: 'How do you think education will change in the next twenty years?', model: 'I expect personalised learning to grow: AI tutors, shorter courses, and skills over degrees. Yet the human teacher will remain essential for motivation and judgement.', tip: 'Prediction + contrast: "I expect…, yet…".' },
    { q: 'Describe a complex problem you solved, and what you learned from it.', model: 'At work, our project was failing because two teams disagreed. I organised a meeting, listened to both sides, and proposed a shared plan. I learned that most conflicts are about communication, not people.', tip: 'Problem → process → lesson. End with a general insight.' },
    { q: 'What does it mean to be a good leader in today\'s world?', model: 'A good leader today listens more than they speak, adapts quickly, and earns trust by being honest about mistakes. Authority alone is no longer enough.', tip: 'Define the quality, then give two or three signs of it.' },
  ],
};

// ---------- 5-STAGE PRONUNCIATION LEVEL-UP ----------
export const PRON_STAGES = [
  { stage: 1, title: 'Clear Sounds', focus: 'th, t, s, sh', text: 'Think three things. Thank you, Tom. She sells sea shells by the sea shore.', tip: 'Slow down. Every sound counts.' },
  { stage: 2, title: 'Word Stress', focus: 'PHOtograph, phoTOgraphy', text: 'I took a photograph. I love photography. The photographic exhibition was beautiful.', tip: 'Find the strong beat in each word.' },
  { stage: 3, title: 'Sentence Rhythm', focus: 'Stress-timed rhythm', text: 'I am going to the market to buy some bread. She works in a big office in the centre of the city.', tip: 'Beat the content words, shrink the small ones.' },
  { stage: 4, title: 'Intonation & Linking', focus: 'Rise/fall, connected speech', text: 'Are you coming? Where are you going? What do you want to do today? I am going to the market.', tip: 'Rise for yes/no, fall for wh-questions. Link the words.' },
  { stage: 5, title: 'Fluent & Persuasive', focus: 'Pauses, emphasis, contrast', text: 'We have a choice. We can wait — or we can act. And that… is why this matters. Today.', tip: 'Pause before the key point. Land the last word.' },
];

// ---------- LIVE TALK: 4 real-time voice conversations ----------
export const LIVE_TALKS = [
  {
    id: 'food', title: 'Ordering Food', place: 'A restaurant',
    lines: [
      { who: 'Waiter', text: 'Good evening! Welcome. Would you like to see the menu?' },
      { who: 'You', text: 'Yes, please. What do you recommend?', hint: 'Ask for a recommendation: "What do you recommend?"' },
      { who: 'Waiter', text: 'The grilled chicken is very popular today.' },
      { who: 'You', text: 'That sounds good. I will have the grilled chicken, please.', hint: 'Order politely: "I will have…, please."' },
      { who: 'Waiter', text: 'Would you like anything to drink?' },
      { who: 'You', text: 'A glass of water, please. And the bill, when we finish.', hint: 'Ask for the bill: "Could I have the bill, please?"' },
    ],
  },
  {
    id: 'directions', title: 'Asking Directions', place: 'A city street',
    lines: [
      { who: 'You', text: 'Excuse me, could you help me? I am looking for the museum.', hint: 'Be polite: "Excuse me, could you help me?"' },
      { who: 'Local', text: 'Of course! Go straight, turn right at the bank.' },
      { who: 'You', text: 'Is it far from here?', hint: 'Ask about distance: "Is it far?"' },
      { who: 'Local', text: 'About ten minutes on foot. It is on your left.' },
      { who: 'You', text: 'Thank you very much! You have been very kind.', hint: 'Thank warmly: "Thank you very much!"' },
    ],
  },
  {
    id: 'smalltalk', title: 'Small Talk at Work', place: 'The office kitchen',
    lines: [
      { who: 'Colleague', text: 'Morning! How was your weekend?' },
      { who: 'You', text: 'It was great, thanks! I went to the park with my family. How about you?', hint: 'Answer, then ask back: "How about you?"' },
      { who: 'Colleague', text: 'Nice! I stayed home and watched a film.' },
      { who: 'You', text: 'Oh, which film? Was it good?', hint: 'Show interest: ask a follow-up question.' },
      { who: 'Colleague', text: 'It was excellent — a comedy. You should watch it!' },
      { who: 'You', text: 'I will! Thanks for the recommendation.', hint: 'React and close warmly.' },
    ],
  },
  {
    id: 'hotel', title: 'Checking In at a Hotel', place: 'Hotel reception',
    lines: [
      { who: 'Reception', text: 'Good afternoon! Welcome to the Grand Hotel. How can I help you?' },
      { who: 'You', text: 'Hello, I have a reservation for two nights under the name Alex Brown.', hint: 'Give your name and the length of stay.' },
      { who: 'Reception', text: 'Yes, here it is. Room 204, on the second floor.' },
      { who: 'You', text: 'Thank you. What time is breakfast?', hint: 'Ask about breakfast times.' },
      { who: 'Reception', text: 'Breakfast is from seven to ten in the restaurant.' },
      { who: 'You', text: 'Perfect, thank you very much!', hint: 'Close politely.' },
    ],
  },
];

// ---------- INTERVIEW: Teacher interview at an international school ----------
export const INTERVIEW_SUBJECTS = ['English', 'Maths', 'Science', 'Physics', 'Chemistry'];

export const INTERVIEW_QUESTIONS = [
  { phase: 'About You', q: 'Please tell me about yourself.', model: 'I am a passionate teacher with six years of experience in international schools. I love helping students grow in confidence, and I believe learning should be joyful and practical.' },
  { phase: 'About You', q: 'Why do you want to teach at our international school?', model: 'Your school values communication, creativity, and respect for every culture — exactly the values I teach by. I want to be part of a team that prepares students for the real world.' },
  { phase: 'About You', q: 'What are your greatest strengths as a teacher?', model: 'I am patient, well organised, and I explain difficult ideas simply. I also build strong relationships with students, so they feel safe to try, make mistakes, and improve.' },
  { phase: 'Methods & Strategies', q: 'How do you make your lessons engaging?', model: 'I start with a real-life question or story, use pair and group work, and end with something students can use outside the classroom. Every lesson has a clear goal and a moment of fun.' },
  { phase: 'Methods & Strategies', q: 'How do you handle a student who is struggling or shy?', model: 'First I listen and find out what is difficult. Then I break the task into small steps, give extra support, and celebrate small wins so the student builds confidence.' },
  { phase: 'Methods & Strategies', q: 'How do you use technology in your classroom?', model: 'I use technology to support learning, not replace it — short videos, interactive quizzes, and tools for speaking practice. I always keep the focus on the student, not the screen.' },
  { phase: 'Subject Knowledge', q: 'What is the most important thing students should learn in your subject?', model: 'In my subject, the most important thing is not memorising facts — it is learning to think, to ask good questions, and to use what they learn in real life.' },
  { phase: 'Subject Knowledge', q: 'How do you assess student progress?', model: 'I use a mix of observation, short quizzes, projects, and speaking tasks. I give feedback quickly and clearly, so students always know their next step.' },
  { phase: 'Subject Knowledge', q: 'Describe a lesson you are proud of.', model: 'I once taught a lesson where students planned their own mini-project and presented it in English. They were nervous at first, but by the end they were proud — and their English improved a lot.' },
  { phase: 'Your Questions', q: 'What questions do you have for us?', model: 'I would love to know how teachers here collaborate, what professional development you offer, and how you support new teachers in their first year.' },
  { phase: 'Your Questions', q: 'Is there anything else you would like us to know?', model: 'Only that I am excited about this opportunity. I bring energy, experience, and a genuine love of teaching — and I would be proud to join your school.' },
];

// Subject-specific Subject Knowledge questions. When a subject has an entry
// here, its three questions replace the three generic Subject Knowledge
// questions (positions 7-9), so every interview still totals 11 questions
// across the same four phases. Subjects without an entry keep the generic set.
export const INTERVIEW_SUBJECT_QUESTIONS = {
  Physics: [
    { phase: 'Subject Knowledge', q: 'How would you explain Newton\u2019s laws of motion to a class of teenagers?', model: 'I would start with things they can see and feel — a football rolling, a trolley speeding up when pushed harder. Then I would link each law to the demo: things keep moving unless a force acts, force equals mass times acceleration, and every action has an equal and opposite reaction. Students predict what will happen first, then test it, so the physics comes from the experiment, not just the formula.' },
    { phase: 'Subject Knowledge', q: 'How do you run a safe, engaging electricity and circuits practical?', model: 'Safety first: low voltage only, checked equipment, and clear rules before anyone touches a circuit. I would have students draw the circuit diagram first, predict what will happen, then build it and test their prediction. We would measure current and voltage, talk about what a short circuit is and why it is dangerous, and finish by fixing a broken circuit together.' },
    { phase: 'Subject Knowledge', q: 'How do you help students understand energy, forces and motion when the maths feels hard?', model: 'I keep the maths small and the physics big: one formula at a time, with real numbers from a demo or a simulation. We measure, draw graphs, and talk about what the graph means before we calculate anything. I connect it to sport and transport — braking distances, jumping, cycling uphill — and use simulations so students can change one variable and see the effect immediately.' },
  ],
  Chemistry: [
    { phase: 'Subject Knowledge', q: 'How would you teach atomic structure and the periodic table to beginners?', model: 'I would build atoms with models — protons and neutrons in the nucleus, electrons in shells — and let students build the first twenty elements themselves. Then I would show how the periodic table is organised: groups with similar properties, periods that fill up shell by shell. We would link it to everyday materials, like why sodium reacts violently with water while neon does nothing.' },
    { phase: 'Subject Knowledge', q: 'How do you teach acids, alkalis and neutralisation safely?', model: 'I would use dilute solutions only, with goggles on and clear rules about never tasting or smelling chemicals directly. Students test household substances with indicators and the pH scale, then carry out a neutralisation — acid plus alkali making a salt and water — and connect it to real life, like antacid tablets calming stomach acid or farmers treating acidic soil.' },
    { phase: 'Subject Knowledge', q: 'How do you plan a chemical reactions practical, including rates of reaction?', model: 'I start with a risk assessment: small quantities, eye protection, and a clear plan for spills. Students change one variable at a time — temperature, concentration, or surface area — and measure how fast gas is produced or how quickly a colour disappears. We plot the results on a graph and explain them simply with collision theory: particles must collide, with enough energy, for a reaction to happen.' },
  ],
};

// Full 11-question interview for a subject: generic questions, with the
// Subject Knowledge phase swapped for the subject-specific set when one exists.
// Unknown subjects (e.g. a saved draft for a removed subject) fall back to
// the generic set, so old drafts and results never crash the interview.
export function interviewQuestionsFor(subject) {
  const specific = INTERVIEW_SUBJECT_QUESTIONS[subject];
  if (!specific || specific.length !== 3) return INTERVIEW_QUESTIONS;
  return [...INTERVIEW_QUESTIONS.slice(0, 6), ...specific, ...INTERVIEW_QUESTIONS.slice(9)];
}

// ---------- LIVE CALL topics ----------
export const LIVE_TOPICS = [
  'Introduce yourself and your dream job',
  'Describe your perfect weekend',
  'Talk about a book or film you love',
  'What would you do with one million dollars?',
  'Describe your hometown to a visitor',
  'Talk about food you love to cook or eat',
];
