// Original subject quizzes (written for MUFA English, no outside material).
// 10 multiple-choice questions each: how to teach the subject + core ideas.
const q = (t, o, a) => ({ q: t, options: o, answer: a });
export const SUBJECT_QUIZ = {
  Maths: [
    q('Which is the best way to introduce negative numbers to a 10-year-old?', ['Use a number line and temperatures', 'Give the rule "minus times minus"', 'Skip it until secondary school', 'Ask them to memorise a table'], 0),
    q('What is 3/4 + 1/4?', ['4/8', '1', '3/16', '1/2'], 1),
    q('A student says 0.5 is smaller than 0.25 because 5 is bigger than 25. What is the misconception?', ['Decimals are read like whole numbers', 'They cannot count', 'They mixed up fractions and percent', 'Nothing, it is correct'], 0),
    q('The area of a rectangle 6 cm by 4 cm is…', ['10 cm²', '20 cm²', '24 cm²', '48 cm²'], 2),
    q('Which activity best builds understanding of multiplication?', ['Repeated copying of tables', 'Arrays and equal groups with objects', 'Timed tests only', 'Watching the teacher solve'], 1),
    q('What is 15% of 200?', ['15', '20', '30', '45'], 2),
    q('A student gets x + 5 = 12 wrong by writing x = 17. What should you teach?', ['Do the same operation on both sides (inverse)', 'Always add', 'Guess and check only', 'Skip algebra'], 0),
    q('The mean of 2, 4, 6, 8 is…', ['4', '5', '6', '20'], 1),
    q('Which question checks real understanding best?', ['What is 7 x 8?', 'Why does 7 x 8 equal 8 x 7?', 'Say the 7 times table', 'Copy the answer'], 1),
    q('The sum of angles in a triangle is…', ['90°', '180°', '270°', '360°'], 1),
  ],
  Science: [
    q('What is the best way to start a lesson on the water cycle?', ['A short demo or question about puddles drying', 'Read the definition', 'A long lecture', 'A test'], 0),
    q('Which is a fair test?', ['Change one thing, keep the rest the same', 'Change everything at once', 'Test once only', 'Guess the result'], 0),
    q('Plants make their food by…', ['Respiration', 'Photosynthesis', 'Digestion', 'Evaporation'], 1),
    q('Which is a physical change?', ['Burning wood', 'Rusting iron', 'Ice melting', 'Baking a cake'], 2),
    q('A student says "heavier things fall faster". What is a good response?', ['Agree', 'Test it: drop two objects together and discuss', 'Ignore it', 'Give a definition'], 1),
    q('Which organ pumps blood around the body?', ['Lungs', 'Liver', 'Heart', 'Kidney'], 2),
    q('What are the three states of matter in school science?', ['Solid, liquid, gas', 'Hot, cold, warm', 'Hard, soft, wet', 'Metal, wood, glass'], 0),
    q('Why do we use a control in an experiment?', ['To compare results', 'To make it longer', 'To use more equipment', 'To confuse students'], 0),
    q('Which is renewable energy?', ['Coal', 'Oil', 'Solar', 'Gas'], 2),
    q('Best safety rule at the start of any lab lesson?', ['Explain rules, goggles, and what to do in an emergency', 'Start the experiment', 'Let students explore freely', 'Skip safety'], 0),
  ],
  Physics: [
    q('The unit of force is the…', ['Joule', 'Newton', 'Watt', 'Pascal'], 1),
    q('Speed = ?', ['Distance ÷ time', 'Time ÷ distance', 'Mass × time', 'Force × distance'], 0),
    q('Which statement is Newton\'s first law?', ['Force = mass × acceleration', 'An object keeps its motion unless a force acts', 'Every action has an equal reaction', 'Energy is never lost'], 1),
    q('A student thinks a moving object needs a constant force. What demo helps?', ['A puck on ice or an air track', 'A formula only', 'A video of a car', 'Nothing'], 0),
    q('Which is a vector quantity?', ['Mass', 'Speed', 'Velocity', 'Time'], 2),
    q('Electric current is measured in…', ['Volts', 'Amperes', 'Ohms', 'Watts'], 1),
    q('Light travels fastest in…', ['Water', 'Glass', 'Air or vacuum', 'Oil'], 2),
    q('Which energy is stored in a stretched spring?', ['Kinetic', 'Elastic potential', 'Thermal', 'Sound'], 1),
    q('Why do we repeat measurements?', ['To reduce random error', 'To make results look good', 'To waste time', 'To change the unit'], 0),
    q('Which helps students link physics to life?', ['Real examples: braking cars, circuits at home', 'Only formulas', 'Only definitions', 'Reading aloud'], 0),
  ],
  Chemistry: [
    q('What is the chemical formula of water?', ['CO2', 'H2O', 'O2', 'NaCl'], 1),
    q('Which is an element?', ['Salt', 'Water', 'Oxygen', 'Air'], 2),
    q('pH below 7 means the solution is…', ['Acidic', 'Neutral', 'Alkaline', 'Pure'], 0),
    q('Which method separates salt from salty water?', ['Filtration', 'Evaporation', 'Magnetism', 'Sieving'], 1),
    q('What is the safest first step when a student spills acid?', ['Follow the school procedure: rinse with plenty of water and tell the teacher', 'Ignore it', 'Wipe with a cloth', 'Add more acid'], 0),
    q('Atoms are made of…', ['Protons, neutrons, electrons', 'Cells', 'Molecules only', 'Compounds'], 0),
    q('A student says "mass disappears when wood burns". How do you respond?', ['Agree', 'Show that gases escape and mass is conserved in a closed system', 'Skip it', 'Give a long lecture'], 1),
    q('Which is a chemical change?', ['Dissolving sugar', 'Melting wax', 'Iron rusting', 'Cutting paper'], 2),
    q('Metals generally…', ['Conduct electricity', 'Are gases', 'Are insulators', 'Dissolve in water'], 0),
    q('Best way to teach the periodic table?', ['Groups, patterns and real uses, not just memorising', 'Memorise all 118', 'Skip it', 'Colour it only'], 0),
  ],
  English: [
    q('Which is the best way to teach a new vocabulary word?', ['Show it in context with an example and a picture', 'Give only the translation', 'Ask students to copy it ten times', 'Skip it'], 0),
    q('Choose the correct sentence.', ['She don\'t like tea.', 'She doesn\'t like tea.', 'She not likes tea.', 'She no like tea.'], 1),
    q('Which question is open-ended?', ['Is it blue?', 'Do you like it?', 'What do you think about it, and why?', 'Is it big?'], 2),
    q('A student makes a speaking mistake. A good first response is to…', ['Recast it correctly and keep the flow', 'Stop and scold', 'Ignore always', 'Laugh'], 0),
    q('The past simple of "go" is…', ['goed', 'went', 'gone', 'going'], 1),
    q('Which activity practises listening best?', ['Listen and answer questions about a short audio', 'Read silently', 'Copy a text', 'Do a grammar table'], 0),
    q('Which is a reading strategy?', ['Skim for the main idea first', 'Read every word aloud', 'Memorise the page', 'Skip the title'], 0),
    q('"I have lived here since 2020." The tense is…', ['Past simple', 'Present perfect', 'Future', 'Past continuous'], 1),
    q('Which grouping gives every student speaking time?', ['Pair work', 'Whole-class lecture', 'Silent reading', 'Copying'], 0),
    q('Best way to check understanding?', ['Ask "Can you explain it in your own words?"', 'Ask "Do you understand?"', 'Move on', 'Give homework only'], 0),
  ],
};
export const SUBJECT_ALIASES = { Maths: 'Maths', Math: 'Maths', Science: 'Science', Physics: 'Physics', Chemistry: 'Chemistry', English: 'English' };
export function quizSubjectFor(type, subject) {
  if (type === 'teaching' && SUBJECT_QUIZ[subject]) return subject;
  return 'English';
}
