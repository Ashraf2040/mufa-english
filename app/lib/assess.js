// Shared, honest assessment of learner English — used by the client AND
// by the API routes, so the server re-scores what the client claims.
// Rules:
//  - Pronunciation is ONLY assessed from real speech (via === 'voice').
//    A typed answer never gets a pronunciation score (null, not a number).
//  - Typed answers are scored on content, grammar and vocabulary only,
//    and any CEFR estimate is labelled rough.
//  - Gibberish / repeated / too-short / off-topic answers score low.
//    Length alone gives no free points: words must be real English words
//    (dictionary hits) or words from the question/model itself, they must
//    not be one word repeated, and they must be relevant to the question.

// A working vocabulary of common English words, used only to tell real
// English apart from gibberish (e.g. "asdf qwer zxcv"). It is not a
// spell-checker: any word in the question or model counts as known too.
const COMMON = new Set(
  ('a an the and or but so if when while because although however then than that this these those it its is am are was were be been being have has had do does did will would can could should may might must i you he she we they me him her us them my your his our their what who whom whose which where when why how all any some no not yes very really just also only even still already always never often sometimes usually today yesterday tomorrow now here there then once twice first second third one two three four five six seven eight nine ten ' +
    'hello hi good morning afternoon evening please thank thanks sorry excuse welcome nice meet meet you love like enjoy hate want need know think feel believe hope try start begin finish go come see look listen hear speak talk say tell ask answer read write learn study teach work play live eat drink sleep walk run sit stand open close give take get put make help show use find keep let call ask question people person man woman boy girl child children friend family mother father sister brother teacher student school class lesson book home house room table chair door window car bus train plane city country world day night week month year time morning night today tomorrow yesterday ' +
    'big small new old young good bad happy sad easy hard fast slow long short high low hot cold warm cool beautiful important different same free busy ready sure true right wrong english language word sentence story film book music song game sport football food water coffee tea breakfast lunch dinner morning evening weekend holiday job work office doctor nurse driver cook teacher student ' +
    'i am from live in my name is years old like love want need can speak english very much every day week study school learn read books watch films play games listen music cook food travel visit friends family help people learn new things good at interested in favourite best because when after before during while if so but and then first next finally also too very really quite pretty much many few more most less little big small easy difficult important interesting fun boring happy sad tired excited proud nervous worried ready sure think believe know mean feel look sound seem become get make take give find keep let begin start finish try use show tell ask answer question example lesson class student teacher school subject maths science art music sport english grammar vocabulary pronunciation reading writing listening speaking homework exam test project group team plan idea problem solution future past present ' +
    'about above after again against below between into through during before after above below under over out off up down in on at to from with without by for of as it is are am was were been be being have has had do does did done will would shall should can could may might must ought need dare used to')
    .split(/\s+/)
    .filter(Boolean),
);

// Function words carry no topic meaning — they are ignored when judging
// whether an answer is actually about the question.
const STOP = new Set(
  ('a an the and or but so if when while because although however then than that this these those it its is am are was were be been being have has had do does did will would can could should may might must i you he she we they me him her us them my your his our their what who whom whose which where why how all any some no not yes very really just also only even still already always never often sometimes usually now here there once twice first second third one two three four five six seven eight nine ten in on at to from with without by for of as to').split(/\s+/),
);

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z'\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function contentWords(text) {
  return tokenize(text).filter((w) => !STOP.has(w));
}

function contextWords(question, model) {
  return new Set(tokenize(`${question || ''} ${model || ''}`));
}

function contextContentWords(question, model) {
  return new Set(contentWords(`${question || ''} ${model || ''}`));
}

// Returns { words, known, hitRate, gibberish, reason, unique, repRatio,
// maxFreq, repeated, relevance, offTopic }
export function analyseText(text, question, model) {
  const words = tokenize(text);
  const ctx = contextWords(question, model);
  const known = words.filter((w) => COMMON.has(w) || ctx.has(w));
  const hitRate = words.length ? known.length / words.length : 0;
  const sentences = String(text || '')
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 1);
  const uniqueKnown = new Set(known);
  const unique = new Set(words);
  const freq = {};
  let maxFreq = 0;
  for (const w of words) { freq[w] = (freq[w] || 0) + 1; maxFreq = Math.max(maxFreq, freq[w]); }
  const repRatio = words.length ? unique.size / words.length : 0;
  // Repetition: one word (or a tiny set) said over and over.
  const repeated = words.length >= 4 && (repRatio < 0.4 || maxFreq >= 8);
  // Relevance: share of the answer's content words that appear in the
  // question or model answer. An answer about something else scores ~0.
  const ctxContent = contextContentWords(question, model);
  const answerContent = contentWords(text);
  const answerContentUnique = new Set(answerContent);
  const overlap = [...answerContentUnique].filter((w) => ctxContent.has(w)).length;
  const relevance = answerContentUnique.size ? overlap / answerContentUnique.size : 0;
  const offTopic = words.length >= 4 && answerContentUnique.size > 0 && relevance === 0;
  let gibberish = false;
  let reason = '';
  if (words.length === 0) {
    gibberish = true;
    reason = 'empty';
  } else if (words.length < 3) {
    gibberish = true;
    reason = 'too short — fewer than 3 words';
  } else if (hitRate < 0.4) {
    gibberish = true;
    reason = 'most words are not recognisable English';
  }
  return { words: words.length, known: known.length, uniqueKnown: uniqueKnown.size, unique: unique.size, repRatio, maxFreq, repeated, relevance, offTopic, hitRate, sentences: sentences.length, gibberish, reason };
}

function connectors(text) {
  return /because|however|although|if\s|when\s|while\s|so\s|but\s|and\s|then\s|first|next|finally/i.test(text || '') ? 1 : 0;
}

// Score a typed answer: content + grammar + vocabulary only.
// Returns pronunciation: null always.
export function assessTyped(text, question, model) {
  const a = analyseText(text, question, model);
  if (a.gibberish) {
    return {
      mode: 'typed', pronunciation: null, grammar: 5, vocabulary: 5, fluency: 5, content: 5,
      overall: 5, cefr: 'A1', rough: true, gibberish: true, repeated: false, offTopic: false, words: a.words,
      tips: [
        'That does not look like English yet — try 2–3 real sentences about the question.',
        'Start with a simple sentence, e.g. "I think … because …".',
      ],
    };
  }
  // Repetition is never rewarded: saying one word 24 times is not
  // speaking. Cap everything near the floor.
  if (a.repeated) {
    return {
      mode: 'typed', pronunciation: null, grammar: 8, vocabulary: 8, fluency: 8, content: 8,
      overall: 8, cefr: 'A1', rough: true, gibberish: false, repeated: true, offTopic: false, words: a.words,
      tips: [
        'You repeated the same word many times — that is not a real answer.',
        'Answer the question in your own words, with 2–3 different sentences.',
        'Use the model answer as a guide, then say it in your own way.',
      ],
    };
  }
  const content = Math.min(
    96,
    Math.round(30 + a.hitRate * 40 + Math.min(18, a.uniqueKnown * 2) + Math.min(8, a.sentences * 4)),
  );
  const grammar = Math.min(
    95,
    Math.round(42 + a.sentences * 9 + connectors(text) * 10 + (a.words >= 15 ? 8 : 0)),
  );
  const vocabulary = Math.min(96, Math.round(35 + a.uniqueKnown * 4 + (a.words > 25 ? 10 : 0)));
  const fluency = Math.min(95, Math.round(a.words < 8 ? 55 : a.words < 15 ? 72 : a.words < 30 ? 85 : 92));
  // Relevance gate: an answer that is grammatical English but about
  // something else entirely cannot score above 40, however fluent it is.
  // Partial relevance scales the score down in proportion.
  const relevanceFactor = a.offTopic ? 0.35 : 0.45 + a.relevance * 0.55;
  const cap = a.offTopic ? 35 : 100;
  const overall = Math.min(cap, Math.round(((content + grammar + vocabulary + fluency) / 4) * relevanceFactor));
  const cefr = overall >= 85 ? 'C1' : overall >= 70 ? 'B2' : overall >= 55 ? 'B1' : overall >= 40 ? 'A2' : 'A1';
  const tips = [];
  const asksWhy = /\bwhy\b/i.test(question || '');
  const givesReason = /\b(?:because|since|as)\s+\S+/i.test(text || '');
  if (asksWhy && givesReason) tips.push('You gave a reason for your answer.');
  else if (asksWhy) tips.push('Check that your answer explains why. You can give a reason in your own words.');
  else tips.push('Compare your answer with the model. Different wording can still answer the question well.');
  if (a.offTopic) tips.push('This text check found few words in common with the prompt. Check whether you answered the question; different wording can still be right.');
  return {
    mode: 'typed', pronunciation: null,
    grammar: grammar, vocabulary: vocabulary,
    fluency: fluency, content: content,
    overall, cefr, rough: true, gibberish: false, repeated: false, offTopic: a.offTopic, words: a.words, relevance: Math.round(a.relevance * 100), tips,
  };
}

// Score a spoken answer (SpeechRecognition transcript + optional confidence).
// Pronunciation is estimated only from what the microphone actually heard:
// how much of the transcript is recognisable English.
export function assessSpoken(text, question, model, confidence) {
  const a = analyseText(text, question, model);
  if (a.gibberish) {
    return {
      mode: 'voice', pronunciation: 5, grammar: 5, vocabulary: 5, fluency: 5, content: 5,
      overall: 5, cefr: 'A1', rough: false, gibberish: true, repeated: false, offTopic: false, words: a.words,
      tips: ['I could not make out real English words — please speak clearly and try again.'],
    };
  }
  const typed = assessTyped(text, question, model);
  const clarity = Math.round(a.hitRate * 100);
  const confRaw = typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : null;
  const conf = confRaw === null ? null : Math.max(0, Math.min(1, confRaw));
  let pronunciation = Math.min(96, Math.round(clarity * 0.7 + (conf === null ? 20 : conf * 30)));
  // A repeated or off-topic spoken answer cannot hide behind a high
  // pronunciation number either.
  if (typed.repeated) pronunciation = Math.min(pronunciation, 15);
  if (typed.offTopic) pronunciation = Math.min(pronunciation, 35);
  const overall = Math.min(typed.offTopic ? 35 : 100, Math.round((pronunciation + typed.grammar + typed.vocabulary + typed.content) / 4));
  const cefr = overall >= 85 ? 'C1' : overall >= 70 ? 'B2' : overall >= 55 ? 'B1' : overall >= 40 ? 'A2' : 'A1';
  return { ...typed, mode: 'voice', pronunciation, overall, cefr, rough: false };
}

export function assessAnswer(text, question, model, via, confidence) {
  return via === 'voice' ? assessSpoken(text, question, model, confidence) : assessTyped(text, question, model);
}

// Interview: score one answer, penalising an answer reused for another question.
// Scripted practice checks the model line, not general proficiency. A
// different response may be appropriate; do not assign it a fabricated grade.
export function assessScriptedTurn(answer, target) {
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const line = normalize(answer);
  if (line && line === normalize(target)) return { score: 100, tip: 'Your response matches the model line.' };
  return { score: null, tip: 'Your wording differs from the model. It may still work here. Compare the two before you continue.' };
}

export function assessInterviewAnswer(text, question, model, via, previousAnswers = []) {
  const norm = String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const repeated = (previousAnswers || []).some((p) => p && p.trim().toLowerCase().replace(/\s+/g, ' ') === norm);
  const base = assessAnswer(text, question, model, via);
  if (repeated) {
    return {
      ...base,
      overall: Math.min(base.overall, 15),
      grammar: Math.min(base.grammar, 20),
      vocabulary: Math.min(base.vocabulary, 20),
      fluency: Math.min(base.fluency, 20),
      content: Math.min(base.content, 15),
      pronunciation: base.pronunciation === null ? null : Math.min(base.pronunciation, 20),
      repeated: true,
      tips: ['You used this exact answer for an earlier question — interviewers notice repetition. Answer each question in your own words, with a fresh example.', ...base.tips.slice(0, 2)],
    };
  }
  return { ...base, repeated: false };
}

export function cefrFor(overall) {
  return overall >= 85 ? 'C1' : overall >= 70 ? 'B2' : overall >= 55 ? 'B1' : overall >= 40 ? 'A2' : 'A1';
}

// Pronunciation Level-Up: recompute a score from raw evidence only.
// `transcript` is what the microphone actually heard, `target` is the
// sentence the learner was asked to say. The score is the share of the
// target's words that appear in the transcript — a client-sent number is
// never used. Returns null when there is no usable evidence.
export function scorePronunciation(transcript, target) {
  const targetWords = [...new Set(tokenize(target))];
  if (!targetWords.length) return null;
  const heard = new Set(tokenize(transcript));
  if (!heard.size) return null;
  const matched = targetWords.filter((w) => heard.has(w)).length;
  return Math.round((matched / targetWords.length) * 100);
}
