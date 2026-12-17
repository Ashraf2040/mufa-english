// Placement question bank. P(level, skill, text, question, options, answerIndex)
// 250 items: 10 per skill per level, so each 25-question attempt draws a varied set.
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
  P('A1', 'G', '', 'This ___ my brother Ahmed.', ['be', 'am', 'are', 'is'], 3),
  P('A1', 'G', '', 'They ___ students at a school in Jeddah.', ['are', 'am', 'be', 'is'], 0),
  P('A1', 'G', '', '___ you like coffee?', ['Do', 'Are', 'Does', 'Is'], 0),
  P('A1', 'G', '', 'She ___ TV every evening.', ['watching', 'watches', 'watchs', 'watch'], 1),
  P('A1', 'G', '', 'I have ___ apple and a banana.', ['some', 'two', 'an', 'a'], 2),
  P('A1', 'G', '', 'There are three ___ on the table.', ['bookes', 'booking', 'book', 'books'], 3),
  P('A1', 'G', '', 'My father ___ in a hospital. He is a doctor.', ['works', 'working', 'is work', 'work'], 0),
  P('A1', 'G', '', 'We ___ football on Fridays.', ['is play', 'play', 'plays', 'playing'], 1),
  P('A1', 'V', '', 'You sit on it. It has four legs. What is it?', ['car', 'book', 'chair', 'milk'], 2),
  P('A1', 'V', '', 'It is cold and white. You drink it. What is it?', ['rice', 'soup', 'bread', 'milk'], 3),
  P('A1', 'V', '', 'Which word is a month?', ['Friday', 'June', 'winter', 'morning'], 1),
  P('A1', 'V', '', 'A baby cat is a ___.', ['puppy', 'kitten', 'lamb', 'goat'], 1),
  P('A1', 'V', '', 'You wear it on your head. What is it?', ['sock', 'glove', 'hat', 'shoe'], 2),
  P('A1', 'V', '', 'It tells you the time. What is it?', ['spoon', 'key', 'mirror', 'clock'], 3),
  P('A1', 'V', '', 'Which word is a colour?', ['green', 'happy', 'quickly', 'table'], 0),
  P('A1', 'V', '', 'Anas and I have the same mother. Anas is my ___.', ['cousin', 'brother', 'father', 'uncle'], 1),
  P('A1', 'R', 'Ali has a red car. He drives to work every day. He works in a bank.', 'Where does Ali work?', ['In a school', 'In a hospital', 'In a shop', 'In a bank'], 3),
  P('A1', 'R', 'Mona is a teacher. She teaches English. Her students are ten years old.', 'What does Mona teach?', ['English', 'Art', 'Maths', 'Science'], 0),
  P('A1', 'R', 'It is seven o\'clock. Sami is eating breakfast. Then he goes to school by bus.', 'How does Sami go to school?', ['By bus', 'On foot', 'By train', 'By car'], 0),
  P('A1', 'R', 'Noura has two brothers and one sister. Her sister\'s name is Huda.', 'How many sisters does Noura have?', ['None', 'One', 'Two', 'Three'], 1),
  P('A1', 'R', 'The shop is open from nine to five. It is closed on Fridays.', 'When is the shop closed?', ['At five', 'On Sundays', 'On Fridays', 'At nine'], 2),
  P('A1', 'R', 'Khalid likes apples and bananas. He does not like oranges.', 'What does Khalid NOT like?', ['Fruit', 'Apples', 'Bananas', 'Oranges'], 3),
  P('A1', 'R', 'Sara\'s cat is small and black. It sleeps on her bed. It drinks milk.', 'What colour is the cat?', ['Black', 'Grey', 'White', 'Brown'], 0),
  P('A1', 'R', 'My name is Fahad. I am from Dammam, but I live in Jeddah now.', 'Where does Fahad live now?', ['Dammam', 'Jeddah', 'Riyadh', 'Mecca'], 1),
  P('A1', 'L', 'The cat is under the table.', 'Where is the cat?', ['In the box', 'On the table', 'Under the table', 'Behind the door'], 2),
  P('A1', 'L', 'My birthday is in May.', 'When is the speaker\'s birthday?', ['In June', 'In March', 'In April', 'In May'], 3),
  P('A1', 'L', 'I have a sandwich and a glass of juice for lunch.', 'What does the speaker drink?', ['Juice', 'Water', 'Milk', 'Tea'], 0),
  P('A1', 'L', 'The film starts at eight o\'clock.', 'When does the film start?', ['7:00', '7:30', '8:00', '9:00'], 2),
  P('A1', 'L', 'Sara is wearing a blue dress today.', 'What is Sara wearing?', ['A black coat', 'Blue shoes', 'A red skirt', 'A blue dress'], 3),
  P('A1', 'L', 'There are fifteen students in my class.', 'How many students are in the class?', ['Fifteen', 'Fourteen', 'Five', 'Fifty'], 0),
  P('A1', 'L', 'Open your books to page ten, please.', 'What page should they open?', ['Page ten', 'Page twelve', 'Page twenty', 'Page two'], 0),
  P('A1', 'L', 'I go to bed at ten o\'clock on school days.', 'When does the speaker go to bed on school days?', ['9:00', '10:00', '11:00', '12:00'], 1),
  P('A1', 'S', 'good morning', 'Say this.', [], 0),
  P('A1', 'S', 'Thank you very much.', 'Say this sentence.', [], 0),
  P('A1', 'S', 'I am from Saudi Arabia.', 'Say this sentence.', [], 0),
  P('A1', 'S', 'The cat is on the table.', 'Say this sentence.', [], 0),
  P('A1', 'S', 'How are you today?', 'Say this sentence.', [], 0),
  P('A1', 'S', 'I like apples and bananas.', 'Say this sentence.', [], 0),
  P('A1', 'S', 'What time is it?', 'Say this sentence.', [], 0),
  P('A1', 'S', 'My house is near the school.', 'Say this sentence.', [], 0),
  P('A2', 'G', '', 'She ___ to school by bus every day.', ['going', 'gone', 'go', 'goes'], 3),
  P('A2', 'G', '', 'I ___ my homework an hour ago.', ['finished', 'finishing', 'finishes', 'finish'], 0),
  P('A2', 'G', '', 'There ___ some milk in the fridge.', ['is', 'are', 'be', 'been'], 0),
  P('A2', 'G', '', 'He is ___ than his brother.', ['tall', 'taller', 'tallest', 'more tall'], 1),
  P('A2', 'G', '', 'We ___ TV when the phone rang.', ['watch', 'watched', 'were watching', 'are watching'], 2),
  P('A2', 'G', '', '___ you ever been to London?', ['Has', 'Did', 'Do', 'Have'], 3),
  P('A2', 'G', '', 'I\'m going to visit my grandmother ___ Sunday.', ['on', 'at', 'from', 'in'], 0),
  P('A2', 'G', '', 'You ___ smoke here. It is not allowed.', ['must', 'mustn\'t', 'don\'t must', 'needn\'t to'], 1),
  P('A2', 'V', '', 'You buy bread at a ___.', ['bank', 'pharmacy', 'bakery', 'bookshop'], 2),
  P('A2', 'V', '', 'The opposite of "hot" is ___.', ['big', 'dry', 'warm', 'cold'], 3),
  P('A2', 'V', '', 'A place where planes arrive and leave is called what?', ['airport', 'harbour', 'station', 'garage'], 0),
  P('A2', 'V', '', 'A person who looks after sick animals is a ___.', ['cook', 'vet', 'farmer', 'nurse'], 1),
  P('A2', 'V', '', 'You need it to open a door. What is it?', ['towel', 'wallet', 'key', 'mirror'], 2),
  P('A2', 'V', '', 'The meal you eat in the morning is ___.', ['snack', 'lunch', 'dinner', 'breakfast'], 3),
  P('A2', 'V', '', 'It is a season. The weather is very cold and it can snow. What is it?', ['winter', 'spring', 'summer', 'autumn'], 0),
  P('A2', 'V', '', 'Your aunt\'s daughter is your ___.', ['niece', 'cousin', 'sister', 'nephew'], 1),
  P('A2', 'R', 'Dear Tom, I am writing to invite you to my birthday party on Saturday. It starts at six o\'clock at my house. Please bring your sister. See you there! Adam', 'What time does the party start?', ['7:00', '8:00', '5:00', '6:00'], 3),
  P('A2', 'R', 'The museum is free on the first Sunday of every month. On other days, tickets cost twenty riyals for adults and ten for children.', 'How much does a child\'s ticket usually cost?', ['Ten riyals', 'Twenty riyals', 'Thirty riyals', 'Free'], 0),
  P('A2', 'R', 'Layla usually walks to work, but today it is raining, so she is taking a taxi.', 'How is Layla going to work today?', ['By car', 'By taxi', 'On foot', 'By bus'], 1),
  P('A2', 'R', 'Our school has a new sports centre. It has a swimming pool and a gym. Students can use it for free after four o\'clock.', 'When can students use the sports centre for free?', ['During lessons', 'After four o\'clock', 'At the weekend only', 'Before school'], 1),
  P('A2', 'R', 'Hi Mum, I\'m at the supermarket. The fridge is empty, so I\'m buying milk, eggs, cheese and some fruit. Do you want anything? Text me. Dana', 'Why is Dana at the supermarket?', ['She is meeting her mum', 'She wants new clothes', 'She works there', 'The fridge is empty'], 3),
  P('A2', 'R', 'Yesterday Omar lost his wallet on the bus. This morning, a passenger found it and gave it to the driver.', 'Who found the wallet?', ['A passenger', 'A policeman', 'Omar', 'The driver'], 0),
  P('A2', 'R', 'The train to Riyadh leaves platform three at 4:45. Passengers should buy tickets before boarding. The journey takes about four hours.', 'What should passengers do before getting on the train?', ['Buy tickets', 'Find platform three', 'Phone the station', 'Eat lunch'], 0),
  P('A2', 'R', 'Waleed is learning English because he wants to study in Canada next year. He has classes three times a week and practises with an app every day.', 'Why is Waleed learning English?', ['For his job', 'To study abroad', 'To teach it', 'To travel for fun'], 1),
  P('A2', 'L', 'Your appointment is on Thursday at quarter to three.', 'When is the appointment?', ['Tuesday at 2:45', 'Thursday at 3:15', 'Thursday at 2:45', 'Thursday at 3:00'], 2),
  P('A2', 'L', 'I bought two kilos of rice and a kilo of sugar.', 'How much sugar did the speaker buy?', ['Two kilos', 'Three kilos', 'Half a kilo', 'One kilo'], 3),
  P('A2', 'L', 'The blue T-shirt is twelve riyals, and the black one is fifteen.', 'How much is the black T-shirt?', ['Fifteen riyals', 'Twenty riyals', 'Twelve riyals', 'Thirteen riyals'], 0),
  P('A2', 'L', 'Please meet me at the cafe in front of the library, not the one next to the bank.', 'Where should they meet?', ['Inside the library', 'Next to the bank', 'In front of the library', 'Behind the school'], 2),
  P('A2', 'L', 'My sister has just had a baby boy. His name is Zaid.', 'What is the baby called?', ['Omar', 'Faisal', 'Sami', 'Zaid'], 3),
  P('A2', 'L', 'Take the second street on the right. The pharmacy is on the corner.', 'Where is the pharmacy?', ['On the corner', 'Next to the bank', 'Opposite the cafe', 'On the left'], 0),
  P('A2', 'L', 'The flight is delayed by forty-five minutes, so we now board at half past six.', 'When do they board now?', ['6:30', '6:45', '5:45', '6:00'], 0),
  P('A2', 'L', 'I wanted to watch the match, but I had to look after my little brother.', 'Why didn\'t the speaker watch the match?', ['He was working', 'He was looking after his brother', 'He was travelling', 'He was ill'], 1),
  P('A2', 'S', 'See you tomorrow.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'I would like a cup of tea, please.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'The weather is very hot today.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'Can you help me, please?', 'Say this sentence.', [], 0),
  P('A2', 'S', 'I went to the beach with my family.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'She has two brothers and a sister.', 'Say this sentence.', [], 0),
  P('A2', 'S', 'Excuse me, where is the bus stop?', 'Say this sentence.', [], 0),
  P('A2', 'S', 'We had dinner at a restaurant last night.', 'Say this sentence.', [], 0),
  P('B1', 'G', '', 'I ___ him since we were at school together.', ['am knowing', 'know', 'knew', 'have known'], 3),
  P('B1', 'G', '', 'If I ___ enough money, I would buy a new phone.', ['have', 'had', 'would have', 'will have'], 1),
  P('B1', 'G', '', 'The report ___ by the team yesterday.', ['was written', 'is writing', 'has written', 'wrote'], 0),
  P('B1', 'G', '', 'She asked me where I ___ the night before.', ['am', 'had been', 'have been', 'would be'], 1),
  P('B1', 'G', '', 'You look tired. You ___ go to bed earlier.', ['would', 'can to', 'should', 'must to'], 2),
  P('B1', 'G', '', 'We missed the opening scene: by the time we arrived, the film ___.', ['has already started', 'starts already', 'would start in a minute', 'had already started'], 3),
  P('B1', 'G', '', 'He suggested ___ to the new Thai restaurant.', ['going', 'go', 'went', 'to go'], 0),
  P('B1', 'G', '', 'I wish I ___ play the guitar as well as you.', ['can', 'could', 'will', 'would'], 1),
  P('B1', 'V', '', 'The flight was ___ because of the storm, so we left six hours late.', ['defended', 'demanded', 'delayed', 'deleted'], 2),
  P('B1', 'V', '', 'She gave me some useful ___ about finding a job.', ['advices', 'advise', 'advising', 'advice'], 3),
  P('B1', 'V', '', 'The opposite of "polite" is ___.', ['kind', 'rude', 'honest', 'shy'], 1),
  P('B1', 'V', '', 'He writes articles for a newspaper. He is a ___.', ['lawyer', 'journalist', 'plumber', 'surgeon'], 1),
  P('B1', 'V', '', 'Can you ___ me your pen? Mine has run out of ink.', ['hire', 'borrow', 'lend', 'rent'], 2),
  P('B1', 'V', '', 'The roads are very ___ tonight because of the ice. Drive slowly.', ['sticky', 'spicy', 'dusty', 'slippery'], 3),
  P('B1', 'V', '', 'They ___ the match 3-1 and moved to the top of the league.', ['won', 'earned', 'gained', 'collected'], 0),
  P('B1', 'V', '', 'I need to ___ some money from the bank to pay for the course.', ['invest', 'withdraw', 'deposit', 'donate'], 1),
  P('B1', 'R', 'City bikes are back. From next month, two hundred shared bicycles will be available at twenty stations around the city. The first thirty minutes of each ride are free, and a day pass costs fifteen riyals.', 'What costs fifteen riyals?', ['Parking a bike', 'The first thirty minutes', 'A day pass', 'A monthly pass'], 2),
  P('B1', 'R', 'When Amal moved to Abha, she found the weather much cooler than in Jeddah. At first she missed her old friends, but she soon joined a hiking club and now spends most weekends in the mountains.', 'What helped Amal spend more time in the mountains?', ['She moved back to Jeddah', 'She started a new job', 'She called her old friends', 'She joined a hiking club'], 3),
  P('B1', 'R', 'Most experts agree that reading to young children helps their language develop. Just ten minutes a day makes a difference, and it does not matter if the same book is read again and again.', 'According to the text, what matters?', ['Reading for ten minutes a day', 'Choosing difficult books', 'Finishing every book', 'Reading many different books'], 0),
  P('B1', 'R', 'A new restaurant has opened on Tahlia Street. The menu changes every week and uses vegetables from local farms. It is closed on Mondays, and booking is recommended at weekends.', 'What is special about the menu?', ['It never changes', 'It uses imported vegetables', 'It changes weekly', 'It is only vegetarian'], 2),
  P('B1', 'R', 'Last year, Fahad decided to run a marathon. He trained three times a week for six months. On the day of the race, he finished in four hours and twenty minutes, slower than he had hoped, but he raised five thousand riyals for charity.', 'Why was the race still a success for Fahad?', ['He broke a record', 'He won a medal', 'He was faster than expected', 'He raised money for charity'], 3),
  P('B1', 'R', 'Many shops now offer "click and collect": you order online and pick up your shopping from the store an hour later. It saves time, and you do not have to wait at home for a delivery.', 'What is the main advantage of click and collect?', ['It saves time', 'The shops are closer', 'Delivery is free', 'It is cheaper'], 0),
  P('B1', 'R', 'Dear Mr Alotaibi, Thank you for your application. We would like to invite you to an interview on Tuesday 14 March at 10 a.m. Please bring your certificates and a form of identification. Kind regards, Huda Khalid, Human Resources', 'What should Mr Alotaibi bring to the interview?', ['Certificates and ID', 'A reference letter', 'A photo', 'A CV only'], 0),
  P('B1', 'R', 'The ancient village of Rijal Almaa, with its stone towers, attracts thousands of visitors every year. The best time to visit is in spring, when the mountains are green and the weather is mild.', 'When is the best time to visit Rijal Almaa?', ['In winter', 'In spring', 'In autumn', 'In summer'], 1),
  P('B1', 'L', 'Good evening. Tonight\'s talk about healthy eating will now take place in the main hall, because the small room is being repainted.', 'Why did the venue change?', ['Too many people came', 'The main hall is warmer', 'The speaker is late', 'The small room is being repainted'], 3),
  P('B1', 'L', 'I normally cook at home, but on Fridays we usually order food or eat out with the family.', 'What does the speaker usually do on Fridays?', ['Orders food or eats out', 'Visits his parents', 'Goes shopping', 'Cooks at home'], 0),
  P('B1', 'L', 'The 9:15 train to Dammam is running about twenty minutes late. We apologise for the delay.', 'How late is the train?', ['Twenty minutes', 'Thirty minutes', 'Nine minutes', 'Fifteen minutes'], 0),
  P('B1', 'L', 'I\'ve decided to give up sugar in my coffee. It was hard at first, but after two weeks I actually prefer it.', 'How does the speaker feel now?', ['He misses the sugar', 'He prefers coffee without sugar', 'He stopped drinking coffee', 'He drinks tea instead'], 1),
  P('B1', 'L', 'Don\'t forget the meeting was moved forward, so we\'ll finish at eleven instead of half past.', 'When will the meeting finish?', ['12:00', '10:30', '11:00', '11:30'], 2),
  P('B1', 'L', 'The tickets were supposed to be eighty riyals each, but because we booked early, we paid sixty.', 'How much did they pay per ticket?', ['Forty riyals', 'Twenty riyals', 'Eighty riyals', 'Sixty riyals'], 3),
  P('B1', 'L', 'I loved the book, but the film was a real disappointment. They changed the ending completely.', 'What did the speaker think of the film?', ['A disappointment', 'Too long', 'Exactly like the book', 'Better than the book'], 0),
  P('B1', 'L', 'Could you water the plants while we\'re away? The ones on the balcony need it every other day, but the ones inside only once a week.', 'How often do the indoor plants need water?', ['Every other day', 'Once a week', 'Twice a week', 'Every day'], 1),
  P('B1', 'S', 'I\'ve been learning English for two years.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'What do you usually do at the weekend?', 'Say this sentence.', [], 0),
  P('B1', 'S', 'I\'m looking forward to the summer holidays.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'Could you tell me the way to the museum?', 'Say this sentence.', [], 0),
  P('B1', 'S', 'If it rains, we\'ll stay at home.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'The food was delicious, but the service was slow.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'I haven\'t finished my homework yet.', 'Say this sentence.', [], 0),
  P('B1', 'S', 'How long have you lived in Jeddah?', 'Say this sentence.', [], 0),
  P('B2', 'G', '', 'Not until the meeting ended ___ the truth about the budget.', ['revealed he', 'he revealed', 'did he reveal', 'he had revealed'], 2),
  P('B2', 'G', '', 'I\'d rather you ___ your phone at our dinner tomorrow.', ['won\'t use', 'didn\'t used', 'had not used', 'didn\'t use'], 3),
  P('B2', 'G', '', 'The project ___ by the time the funding runs out.', ['will have been completed', 'will be completing', 'has completed', 'will complete'], 0),
  P('B2', 'G', '', '___ the heavy traffic, we arrived on time.', ['In spite', 'Although', 'Despite', 'However'], 2),
  P('B2', 'G', '', 'She denied ___ the documents before they were signed.', ['alter', 'altered', 'to alter', 'altering'], 3),
  P('B2', 'G', '', 'The report was so confusing ___ nobody understood it.', ['that', 'as', 'what', 'which'], 0),
  P('B2', 'G', '', 'It\'s high time the council ___ something about the potholes.', ['did', 'do', 'has done', 'does'], 0),
  P('B2', 'G', '', 'Hardly ___ the station when the train left.', ['we had reached', 'had we reached', 'we reached', 'did we reached'], 1),
  P('B2', 'V', '', 'The two companies agreed to ___ their resources to develop the new product.', ['drain', 'sink', 'pool', 'spill'], 2),
  P('B2', 'V', '', 'His explanation was completely ___. Nobody believed a word of it.', ['credible', 'credulous', 'plausible', 'implausible'], 3),
  P('B2', 'V', '', 'The old factory is being ___ into loft apartments.', ['convicted', 'converted', 'conversed', 'conveyed'], 1),
  P('B2', 'V', '', 'She has a ___ memory; she remembers every detail of her childhood.', ['vain', 'vivid', 'vague', 'vacant'], 1),
  P('B2', 'V', '', 'The government plans to ___ taxes on sugary drinks to improve public health.', ['arouse', 'rise', 'raise', 'arise'], 2),
  P('B2', 'V', '', 'The journalist was praised for her ___ reporting during the crisis; she never exaggerated the facts.', ['superficial', 'biased', 'sensational', 'objective'], 3),
  P('B2', 'V', '', 'His remarks were completely ___ to the topic we were discussing.', ['irrelevant', 'irrational', 'irresistible', 'irreplaceable'], 0),
  P('B2', 'V', '', 'The company\'s profits have ___ dramatically since the new manager took over.', ['soured', 'soared', 'sourced', 'sewed'], 1),
  P('B2', 'R', 'A growing number of companies now let staff work four days a week instead of five. Early trials suggest that productivity does not fall; in some cases it rises, because employees waste less time and feel more loyal to their employer. Critics, however, warn that fitting five days of work into four can lengthen the working day and increase stress.', 'What concern do critics have?', ['Trials cost too much', 'Productivity always falls', 'Working days may become longer and more stressful', 'Employees become less loyal'], 2),
  P('B2', 'R', 'Although the desert covers most of the Arabian Peninsula, early farming communities thrived where underground water reached the surface. These oases became stopping points on trade routes, and some grew into towns. Today, many of those same towns are modern cities.', 'Why did oases become towns?', ['They were near the sea', 'They had oil', 'They had the best climate', 'They were on trade routes'], 3),
  P('B2', 'R', 'The museum\'s new exhibition explores how coffee spread from Yemen to the rest of the world. Visitors can see original fifteenth-century pots, follow the trade routes on interactive maps, and, of course, taste three varieties in the cafe.', 'Which activity is NOT mentioned?', ['Buy coffee beans', 'See old coffee pots', 'Use interactive maps', 'Taste coffee'], 0),
  P('B2', 'R', 'Recycling rates have doubled in the past decade, yet the amount of waste produced per person has hardly changed. Experts say this is because we simply buy more than we used to. Real progress, they argue, will come only when consumption itself falls.', 'Why has waste per person hardly changed?', ['Experts disagree', 'Recycling does not work', 'People consume more than before', 'Collection systems are weak'], 2),
  P('B2', 'R', 'In a recent experiment, volunteers who learnt a new skill before bed and were then played a sound linked to it during sleep remembered the skill better the next day. The researchers caution that the effect is small and that sleep cannot replace practice.', 'What do the researchers say?', ['The method works for everyone', 'Volunteers practised too little', 'Sleep can replace practice', 'The improvement is limited'], 3),
  P('B2', 'R', 'The city has announced that cars will be banned from the historic centre from next year. Deliveries will be allowed before 9 a.m., and residents with permits can still enter. Shop owners are divided: some fear losing customers, while others expect more foot traffic from tourists.', 'Who can still drive into the centre?', ['Residents with permits', 'Delivery drivers all day', 'Taxi drivers at night', 'Tourists with maps'], 0),
  P('B2', 'R', 'When the novelist was asked why she wrote her first draft in pencil, she explained that a keyboard made her too quick to commit. The slow movement of the pencil, she said, gave each sentence time to settle before the next began.', 'Why does she use a pencil?', ['It slows her thinking usefully', 'It is cheaper', 'Her publisher asks for it', 'She cannot type'], 0),
  P('B2', 'R', 'Online reviews have changed how we choose restaurants, but they are not always honest. Some businesses pay for five-star ratings, while rivals post fake complaints. Regulators are beginning to fine platforms that fail to remove obviously fake reviews.', 'What are regulators doing?', ['Fining businesses that pay for ads', 'Punishing platforms that keep fake reviews', 'Banning negative reviews', 'Closing review websites'], 1),
  P('B2', 'L', 'I\'ve looked at your proposal, and to be honest, the figures don\'t quite add up. If you can get me a revised budget by Friday, I\'ll consider it.', 'What must the person do?', ['Wait until next month', 'Withdraw the proposal', 'Send a corrected budget by Friday', 'Explain the figures now'], 2),
  P('B2', 'L', 'We were going to spend the weekend camping, but the forecast changed, so we\'ve booked a small hotel instead. It\'s a shame, but at least we\'ll still get away.', 'Why did they book a hotel?', ['The hotel was cheaper', 'They wanted more comfort', 'The campsite closed', 'The weather forecast changed'], 3),
  P('B2', 'L', 'The main car park is closed for repairs. Drivers should use the south entrance and avoid the narrow road behind the station altogether.', 'What warning does the speaker give?', ['Stay off the road behind the station', 'Leave before the car park closes', 'Avoid the south entrance', 'Park behind the station'], 0),
  P('B2', 'L', 'I used to think I\'d hate working from home, but honestly, the quiet has made me far more productive. I only miss the coffee breaks with colleagues.', 'What does the speaker miss?', ['The commute', 'Coffee breaks with colleagues', 'The office furniture', 'Working less'], 1),
  P('B2', 'L', 'If you could take the minutes this time, that would be great. Youssef did them last week, and Lina is presenting today.', 'Why is someone new being asked to take the minutes?', ['The speaker forgot to ask', 'They are on holiday', 'Youssef did them last week and Lina is presenting', 'They do not know how'], 2),
  P('B2', 'L', 'The concert hall says refunds will be given automatically to everyone who booked online, but people who bought tickets at the box office need to go back there in person.', 'Who must go in person for a refund?', ['Season ticket holders', 'Everyone', 'Online bookers', 'Box-office buyers'], 3),
  P('B2', 'L', 'It\'s not the long hours that bother me; it\'s the constant interruptions. I can hardly finish a sentence without the phone ringing.', 'What bothers the speaker?', ['The constant interruptions', 'The salary', 'The phone itself', 'The long hours'], 0),
  P('B2', 'L', 'Before the bridge was built, the ferry was the only way across, and in winter the crossing could take half a day.', 'What was the crossing like in winter before the bridge?', ['Quick but expensive', 'It could take half a day', 'It was impossible', 'It was free'], 1),
  P('B2', 'S', 'I would have called you, but my phone was dead.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'The results were better than we had expected.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'She\'s responsible for training the new employees.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'Despite the delay, we managed to arrive on time.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'Could you explain what the problem is, exactly?', 'Say this sentence.', [], 0),
  P('B2', 'S', 'The company has decided to expand into new markets.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'I\'ve been meaning to get in touch with you for ages.', 'Say this sentence.', [], 0),
  P('B2', 'S', 'It\'s worth visiting the old town if you have time.', 'Say this sentence.', [], 0),
  P('C1', 'G', '', '___ had she finished speaking than the questions started.', ['Scarcely', 'Barely', 'No sooner', 'Hardly'], 2),
  P('C1', 'G', '', 'The committee recommended that the funds ___ allocated more fairly.', ['being', 'to be', 'been', 'be'], 3),
  P('C1', 'G', '', 'He is believed ___ the money last year.', ['to have stolen', 'stealing', 'having stolen', 'to steal'], 0),
  P('C1', 'G', '', 'We apologize for any inconvenience ___.', ['to cause', 'causing', 'caused', 'cause'], 2),
  P('C1', 'G', '', 'Not only ___ late, but he also forgot the documents.', ['he had been', 'had he', 'he was', 'was he'], 3),
  P('C1', 'G', '', 'The report, ___ findings were leaked to the press, has caused a scandal.', ['whose', 'which', 'of which', 'who\'s'], 0),
  P('C1', 'G', '', 'So ___ was the evidence that the case was dismissed.', ['flimsy', 'flimsily', 'flimsiness', 'more flimsy'], 0),
  P('C1', 'G', '', 'Little ___ that his decision would change the company forever.', ['he knew', 'did he know', 'he knows', 'knew he'], 1),
  P('C1', 'V', '', 'The negotiations reached an ___ when neither side would compromise.', ['imprint', 'impediment', 'impasse', 'impulse'], 2),
  P('C1', 'V', '', 'Her argument was so ___ that even her opponents had to concede the point.', ['fallacious', 'tenuous', 'specious', 'cogent'], 3),
  P('C1', 'V', '', 'His face stayed ___ throughout the interview, revealing no emotion.', ['impatient', 'impassive', 'impassioned', 'impartial'], 1),
  P('C1', 'V', '', 'The new policy will ___ the existing one, which will remain in effect until March.', ['surmise', 'supersede', 'supervise', 'suppress'], 1),
  P('C1', 'V', '', 'His ___ spending habits left him deep in debt.', ['frugal', 'thrifty', 'profligate', 'parsimonious'], 2),
  P('C1', 'V', '', 'The treaty ___ a new era of cooperation between the two countries.', ['hindered', 'hampered', 'halted', 'heralded'], 3),
  P('C1', 'V', '', 'She spoke ___ about the proposal, listing its flaws one by one.', ['scathingly', 'soothingly', 'sparingly', 'sporadically'], 0),
  P('C1', 'V', '', 'Clients described the manager\'s manner as ___: he cut them off and gave curt replies.', ['amiable', 'brusque', 'courteous', 'genial'], 1),
  P('C1', 'R', 'It is often assumed that the printing press single-handedly transformed European society. In reality, its impact was gradual and uneven: literacy rose fastest where books were cheap and commerce strong, while in other regions manuscript culture persisted for generations.', 'What does the writer emphasize?', ['Commerce delayed literacy', 'The press changed everything at once', 'The impact varied by region and took time', 'Manuscripts disappeared quickly'], 2),
  P('C1', 'R', 'Proponents of universal basic income argue that it would simplify welfare systems and provide security in an age of automation. Opponents counter that its cost would be prohibitive and that it might discourage work, though pilot schemes have so far shown little evidence of the latter.', 'What have pilot schemes suggested?', ['Welfare systems improved', 'The cost is manageable', 'People work less when paid', 'Little sign that it discourages work'], 3),
  P('C1', 'R', 'The architect\'s refusal to compromise on materials raised costs by a third, yet it is precisely this intransigence to which the building owes its extraordinary durability. Whether the client considers that a fair exchange is another matter.', 'What does the writer imply about the client?', ['The client may not think the trade-off worthwhile', 'The client fired the architect', 'The building was too fragile', 'The client approved of the extra cost'], 0),
  P('C1', 'R', 'Memory is not a video recorder. Each act of recall reconstructs the event, and details can be reshaped by suggestion, stress or the simple passage of time. This is why courts increasingly treat confident eyewitness testimony with caution.', 'Why are courts cautious about eyewitness testimony?', ['Memories improve over time', 'Witnesses often lie', 'Recall can be distorted by many factors', 'Judges distrust confidence'], 2),
  P('C1', 'R', 'While the volcano\'s eruption devastated the immediate area, its global effects were subtler: ash in the stratosphere slightly cooled the planet for two years, disrupting harvests as far away as Europe. The lesson is that regional disasters can have consequences far beyond their origin.', 'What is the writer\'s main point?', ['Ash improved European harvests', 'Eruptions are becoming more frequent', 'Volcanoes only affect nearby regions', 'Regional disasters can have distant effects'], 3),
  P('C1', 'R', 'The biographer faced a dilemma: the letters revealed a side of the statesman that was less than admirable, yet omitting them would have made the account incomplete. In the end she included them, trusting readers to weigh greatness and flaws together.', 'What did the biographer decide?', ['To include the letters and let readers judge', 'To destroy the letters', 'To publish only the letters', 'To omit the letters'], 0),
  P('C1', 'R', 'The experiment appeared to confirm the hypothesis, but the margin of error was wide, and two later attempts to replicate the findings failed. The original team maintains that differences in procedure explain the discrepancy.', 'What is the current state of the findings?', ['Uncertain after failed replications', 'Accepted by all teams', 'Fully confirmed', 'Disproved beyond doubt'], 0),
  P('C1', 'R', 'Remote work has not emptied the office so much as redefined it. Companies are shrinking floor space but investing in shared areas designed for collaboration, on the assumption that people will come in to work together, not to sit alone at a desk.', 'How are companies changing offices?', ['Closing offices entirely', 'Smaller space with more shared areas', 'Charging staff to attend', 'Removing all desks'], 1),
  P('C1', 'L', 'Far from resolving the dispute, the mediator\'s proposal managed to harden both sides\' positions, and talks have now been suspended indefinitely.', 'What was the effect of the proposal?', ['It delayed the talks by a week', 'It resolved the dispute', 'It made both sides firmer and stopped the talks', 'It was ignored by both sides'], 2),
  P('C1', 'L', 'I wouldn\'t go so far as to call the policy a failure, but its benefits have been unevenly distributed, to put it mildly.', 'What does the speaker think?', ['The policy should be abandoned', 'The policy is a total failure', 'The policy helped everyone equally', 'The benefits reached some groups more than others'], 3),
  P('C1', 'L', 'The documentary is compelling viewing, though its tendency to present speculation as fact undermines its credibility.', 'What criticism does the speaker make?', ['It treats guesses as facts', 'It is too short', 'It lacks interviews', 'It is boring'], 0),
  P('C1', 'L', 'Were it not for the last-minute intervention of the auditors, the error would have gone unnoticed until the end of the financial year.', 'What happened?', ['The auditors caused the error', 'The error was never found', 'Auditors caught the error just in time', 'The year ended with the error'], 2),
  P('C1', 'L', 'She accepted the award with characteristic modesty, deflecting praise onto her team and remarking that luck had played no small part.', 'How did she respond to the award?', ['She declined the award', 'She criticized the judges', 'She took full credit', 'She gave credit to her team and to luck'], 3),
  P('C1', 'L', 'The minister\'s statement was notable less for what it said than for what it left unsaid: no mention of funding, no timeline, and no acknowledgment of the earlier promise.', 'Why was the statement notable?', ['What it failed to mention', 'Its clear timeline', 'Its apology', 'Its detailed funding plan'], 0),
  P('C1', 'L', 'We had counted on the sponsorship covering the venue, so when it fell through, we had to choose between scaling the event down and cancelling it outright.', 'What happened after the sponsorship failed?', ['They had to shrink it or cancel it', 'They found a new sponsor', 'They sold the venue', 'The event grew'], 0),
  P('C1', 'L', 'The novel\'s opening is deceptively gentle; only in retrospect does the reader realize how skilfully the tension was seeded in those first quiet chapters.', 'What does the speaker say about the opening?', ['It is full of action', 'Its tension only becomes clear later', 'It is confusing', 'It spoils the ending'], 1),
  P('C1', 'S', 'Had I known about the delay, I would have taken the earlier train.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'The findings, though preliminary, were consistent with our expectations.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'Not only did they apologize, but they also offered compensation.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'The proposal is unlikely to be approved in its current form.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'She has a remarkable ability to remain calm under pressure.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'The committee\'s decision was met with widespread criticism.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'However difficult the task may seem, it is not impossible.', 'Say this sentence.', [], 0),
  P('C1', 'S', 'The exhibition runs until the end of the month, so there is no need to rush.', 'Say this sentence.', [], 0),
  P('B2', 'L', 'I signed up for the morning session because it included a practical demonstration. The organiser has now moved the demonstration to the afternoon, so I am thinking of switching.', 'Why might the speaker change sessions?', ['The organiser cancelled the event', 'The morning session is full', 'The demonstration was moved', 'The afternoon session costs less'], 2),
];
// Keep retired IDs scorable for older clients; never draw their items in a new attempt.
// p30 had an incorrect legacy key. p250 replaces it in the active bank.
const RETIRED = new Set(['p30']);
const ALL = RAW.map((x, i) => ({ id: 'p' + i, ...x }));
export const PLACEMENT = ALL.filter((x) => !RETIRED.has(x.id));
export const publicItem = (it) => ({ id: it.id, lv: it.lv, sk: it.sk, text: it.text, q: it.q, o: it.o });
export const byId = (id) => ALL.find((x) => x.id === id);
export const ORDER4 = ['G', 'V', 'R', 'L'];
export const ORDER5 = ['G', 'V', 'R', 'L', 'S'];
export const START_PTRS = { G: 2, V: 2, R: 2, L: 2, S: 2 };
export const maxQ = (order) => order.length * 5;
// Each skill has its own difficulty pointer, so easy listening or reading streaks cannot lift grammar questions.
export function nextQuestion(asked, ptrs, order = ORDER4, previous = []) {
  const sk = order[asked.length % order.length];
  const used = new Set(asked.map((x) => x.id));
  const recent = new Set(previous);
  const base = ptrs[sk];
  for (let d = 0; d < 5; d++) for (const j of d ? [base + d, base - d] : [base]) {
    if (j < 0 || j > 4) continue;
    const pool = PLACEMENT.filter((x) => x.sk === sk && x.lv === PLEVELS[j] && !used.has(x.id));
    if (pool.length) {
      const fresh = pool.filter((x) => !recent.has(x.id));
      const choices = fresh.length ? fresh : pool;
      return choices[Math.floor(Math.random() * choices.length)];
    }
  }
  const rest = PLACEMENT.filter((x) => order.includes(x.sk) && !used.has(x.id));
  return rest.length ? rest[Math.floor(Math.random() * rest.length)] : null;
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
  const used = tested.filter((k) => k !== 'S' || speakingTested);
  const si = {}; for (const k of used) si[k] = idxOf(k);
  // Equal weight: the level is the average of the tested skill levels, rounded down (a level must be earned on average).
  const mix = used.length ? used.reduce((t, k) => t + si[k], 0) / used.length : 0;
  const idx = Math.max(0, Math.min(4, Math.floor(mix + 0.001)));
  const allC = Object.values(skills).reduce((q, x) => q + x.c, 0);
  const vals = used.map((k) => si[k]); const spread = vals.length ? Math.max(...vals) - Math.min(...vals) : 0;
  const level = PLEVELS[idx];
  const sk = {}; const skl = {};
  for (const k of used) { sk[SKILL_NAME[k]] = Math.round((skills[k].c / skills[k].t) * 100); skl[SKILL_NAME[k]] = PLEVELS[si[k]]; }
  return { level, n, correct: allC, skills: sk, skillLevels: skl, per, capped: spread >= 2, listeningTested: used.includes('L'), speakingTested };
    }
