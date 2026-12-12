// MUFA IELTS Preparation — Writing tasks (Academic module).
// ORIGINAL practice tasks in the official format: Task 1 describes a chart
// (150+ words, about 20 minutes), Task 2 is an essay (250+ words, about 40
// minutes). The chart data below is invented for practice. Model answers are
// original and shown only AFTER the learner submits.

export const IELTS_WRITING = {
  task1: {
    minutes: 20,
    minWords: 150,
    prompt: 'The chart below shows the percentage of households that owned their home in three countries in 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    chart: {
      title: 'Home ownership (% of households)',
      series: ['2000', '2020'],
      rows: [
        { label: 'Country A', values: [72, 65] },
        { label: 'Country B', values: [55, 68] },
        { label: 'Country C', values: [80, 78] },
      ],
    },
    guidance: [
      'Write at least 150 words.',
      'Start with one sentence that says what the chart shows (paraphrase, do not copy the question).',
      'Give an overview: what is the biggest trend or contrast? (Country B rose while A and C fell.)',
      'Support the overview with the key numbers; do not list every figure.',
    ],
    model: 'The bar chart compares the proportion of households that owned their home in three countries in 2000 and 2020.\n\nOverall, home ownership fell slightly in Countries A and C, while Country B saw a marked rise, overtaking Country A by the end of the period. Country C had the highest ownership rate in both years.\n\nIn 2000, four out of five households in Country C owned their home, the highest figure on the chart, and this dipped only slightly to 78% in 2020. Country A began at 72%, but ownership there fell more sharply, dropping seven points to 65%.\n\nCountry B moved in the opposite direction. Starting from the lowest figure, just over half of households at 55%, it reached 68% in 2020, finishing three points above Country A. This was the largest change recorded in any of the three countries.\n\nIt is clear from the data that the gap between the three countries narrowed over the two decades, with ownership rates ending within thirteen points of each other.',
  },
  task2: {
    minutes: 40,
    minWords: 250,
    prompt: 'Some people believe that university education should be free for all students, while others argue that students should pay for their own tuition. Discuss both views and give your own opinion.',
    guidance: [
      'Write at least 250 words.',
      'Introduce the topic and state what the essay will do.',
      'Give one paragraph to each view, with a reason and an example for each.',
      'Finish with your own opinion — a real position, not a summary of both sides.',
    ],
    model: 'Whether university education should be free is a question that divides opinion. Those in favour see education as a public good, while opponents believe individuals should invest in their own futures. This essay examines both positions before arguing that a mixed system serves society best.\n\nSupporters of free tuition point to equality. When university is free, a talented student from a poor family has the same chance as a wealthy one, and society benefits from skills that would otherwise be lost. Imagine a rural student who can afford transport but cannot afford tuition: removing the fee could be the difference between enrolling and leaving education altogether. Furthermore, graduates who leave university without debt can take risks — starting businesses or choosing careers in teaching and nursing — that indebted graduates often cannot afford.\n\nOn the other hand, those who favour fees argue that degrees bring large personal rewards, so it is fair that students share the cost. Free education, they say, must be paid for by all taxpayers, including many who never attended university. There is also a risk that students value what costs them nothing; fees, in this view, encourage commitment and reduce drop-out rates.\n\nIn my opinion, the strongest system combines both ideas. Tuition should be free for students from low-income families and for degrees that serve urgent public needs, such as medicine and teaching, while wealthier students contribute to their costs. This protects equality of opportunity without asking the whole of society to fund every degree equally. Education is both a private investment and a public good, and the fairest funding model treats it as exactly that.',
  },
};
