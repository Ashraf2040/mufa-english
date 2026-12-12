// Builds the per-variety job lists for render-variant.py:
//   us-phonics (LibriTTS High speaker p7398), us/gb-reading, us/gb-coach,
//   gb-voice (VCTK p225). Emits JSON files into the directory given.
import { registerHooks } from 'node:module';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { LESSONS, COACH_QUESTIONS, PRON_STAGES, PHONICS } = await import('../app/data/content.js');
const { SOUNDS } = await import('../app/data/phonics44.js');
const { PATTERNS, VOWEL_AUDIO_WORDS } = await import('../app/data/wordPatterns.js');
const outdir = process.argv[2];
mkdirSync(outdir, { recursive: true });
const US = 658;   // LibriTTS High p7398
const GB = 107;   // VCTK p225 speaker index in the retrained model config
const phrase = (words) => words.join('. ') + '.';
// phonics: same names and text as generate-phonics-audio.mjs
const phonics = [];
const addWords = (name, words, individual = true) => {
  phonics.push({ out: `us-phonics-audio/${name}.mp3`, text: phrase(words), speaker: US, length_scale: 1.45, bitrate: '40k' });
  if (individual) words.forEach((word, i) => phonics.push({ out: `us-phonics-audio/${name}-${i + 1}.mp3`, text: `${word}.`, speaker: US, length_scale: 1.45, bitrate: '40k' }));
};
SOUNDS.forEach(({ words }, i) => addWords(`sound-${i + 1}`, words));
PATTERNS.forEach(({ id, words }) => addWords(`pattern-${id}`, words));
addWords('pattern-vowels', VOWEL_AUDIO_WORDS, false);
PHONICS.forEach(({ letter, word, sentence }) => phonics.push({ out: `us-phonics-audio/letter-${letter}.mp3`, text: `${letter}. ${word}. ${sentence}`, speaker: US, length_scale: 1.45, bitrate: '40k' }));
writeFileSync(join(outdir, 'us-phonics.json'), JSON.stringify(phonics));
// reading + coach: same names and text as generate-curriculum-narration.mjs
const reading = [];
for (const { id, skill, script } of LESSONS) {
  if (skill !== 'Reading') continue;
  if (!/^[A-C][12]-Reading-\d+$/.test(id) || !script.length || script.some((line) => !line.text.trim())) throw new Error(`Invalid reading lesson: ${id}`);
  reading.push({ text: script.map((line) => line.text).join('\n\n'), name: `${id}.mp3` });
  if (script.length > 1) script.forEach(({ text }, i) => reading.push({ text, name: `${id}-${i + 1}.mp3` }));
}
const coach = [];
for (const [level, questions] of Object.entries(COACH_QUESTIONS)) {
  if (!/^[A-C][12]$/.test(level)) throw new Error(`Invalid coach level: ${level}`);
  questions.forEach(({ q, model }, i) => {
    coach.push({ text: q, name: `${level}-${i + 1}-question.mp3` });
    coach.push({ text: model, name: `${level}-${i + 1}-model.mp3` });
  });
}
for (const { stage, text } of PRON_STAGES) coach.push({ text, name: `stage-${stage}.mp3` });
const tag = (jobs, dir, speaker) => jobs.map(({ text, name }) => ({ out: `${dir}/${name}`, text, speaker, length_scale: speaker === US ? 1.5 : 1.35, bitrate: '40k' }));
writeFileSync(join(outdir, 'us-reading.json'), JSON.stringify(tag(reading, 'us-reading-audio', US)));
writeFileSync(join(outdir, 'gb-reading.json'), JSON.stringify(tag(reading, 'gb-reading-audio', GB)));
writeFileSync(join(outdir, 'us-coach.json'), JSON.stringify(tag(coach, 'us-coach-audio', US)));
writeFileSync(join(outdir, 'gb-coach.json'), JSON.stringify(tag(coach, 'gb-coach-audio', GB)));
// gb-voice: Reham's fixed interview lines in the VCTK voice. Name-bearing
// pattern entries stay American-free: the browser voice says the learner's
// name correctly, so they are intentionally absent from gb-voice/manifest.
const manifest = JSON.parse(readFileSync(new URL('../public/voice/manifest.json', import.meta.url)));
const voice = manifest.filter((e) => e.k).map((e) => ({ out: `gb-voice/${e.f}`, text: e.k, speaker: GB, length_scale: 1.35, bitrate: '40k' }));
writeFileSync(join(outdir, 'gb-voice.json'), JSON.stringify(voice));
writeFileSync(join(outdir, 'gb-voice-manifest.json'), JSON.stringify(manifest.filter((e) => e.k)));
console.log(JSON.stringify({ phonics: phonics.length, reading: reading.length, coach: coach.length, voice: voice.length }));
