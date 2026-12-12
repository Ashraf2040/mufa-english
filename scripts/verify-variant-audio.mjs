// Post-generation invariant check for the per-variety audio sets: every
// dialogue scene has a matching MP3 and cue list in BOTH varieties, and every
// phonics/reading/coach/voice file the app can request exists in both
// variety folders.
import { registerHooks } from 'node:module';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { LESSONS, CONVERSATIONS, SITUATIONS, COACH_QUESTIONS, PRON_STAGES, PHONICS } = await import('../app/data/content.js');
const { SOUNDS } = await import('../app/data/phonics44.js');
const { PATTERNS, VOWEL_AUDIO_WORDS } = await import('../app/data/wordPatterns.js');
const gbCues = (await import('../app/data/dialogueAudio.json', { with: { type: 'json' } })).default;
const usCues = (await import('../app/data/dialogueAudioUs.json', { with: { type: 'json' } })).default;
const scenes = [];
for (const [level, list] of Object.entries(CONVERSATIONS)) {
  for (const c of list) scenes.push([c.id, c.lines.length]);
  SITUATIONS[level].forEach((s, i) => scenes.push([`situation-${level}-${i + 1}`, s.lines.length]));
}
for (const l of LESSONS) if (l.skill !== 'Reading') scenes.push([l.id.replace(/[^a-zA-Z0-9-]+/g, '-'), l.script.length]);
let failures = 0;
const fail = (msg) => { console.log('FAIL ' + msg); failures++; };
const mp3ok = (path) => { if (!existsSync(path)) { fail(`${path}: missing`); return; } if (statSync(path).size < 3000) fail(`${path}: suspiciously small (${statSync(path).size})`); };
for (const [id, n] of scenes) {
  for (const [dir, cues] of [['dialogue-audio', gbCues], ['us-dialogue-audio', usCues]]) {
    const c = cues[id];
    if (!c) { fail(`${id}: no cue entry (${dir})`); continue; }
    if (c.length !== n) { fail(`${id}: ${c.length} cues for ${n} lines (${dir})`); continue; }
    for (let i = 1; i < c.length; i++) if (!(c[i] > c[i - 1])) fail(`${id}: cues not increasing at ${i} (${dir})`);
    mp3ok(fileURLToPath(new URL(`../public/${dir}/${id}.mp3`, import.meta.url)));
  }
}
// small sets
const small = { 'phonics-audio': [], 'us-phonics-audio': [], 'reading-audio': [], 'us-reading-audio': [], 'gb-reading-audio': [], 'coach-audio': [], 'us-coach-audio': [], 'gb-coach-audio': [], 'voice': [], 'gb-voice': [] };
SOUNDS.forEach(({ words }, i) => { small['phonics-audio'].push(`sound-${i + 1}.mp3`); words.forEach((w, j) => small['phonics-audio'].push(`sound-${i + 1}-${j + 1}.mp3`)); });
PATTERNS.forEach(({ id, words }) => { small['phonics-audio'].push(`pattern-${id}.mp3`); words.forEach((w, j) => small['phonics-audio'].push(`pattern-${id}-${j + 1}.mp3`)); });
VOWEL_AUDIO_WORDS.forEach((w, j) => small['phonics-audio'].push(`pattern-vowels-${j + 1}.mp3`));
PHONICS.forEach(({ letter }) => small['phonics-audio'].push(`letter-${letter}.mp3`));
small['us-phonics-audio'] = [...small['phonics-audio']];
for (const { id, skill, script } of LESSONS) {
  if (skill !== 'Reading') continue;
  for (const dir of ['reading-audio', 'us-reading-audio', 'gb-reading-audio']) small[dir].push(`${id}.mp3`);
  if (script.length > 1) script.forEach((s, i) => { for (const dir of ['reading-audio', 'us-reading-audio', 'gb-reading-audio']) small[dir].push(`${id}-${i + 1}.mp3`); });
}
for (const [level, questions] of Object.entries(COACH_QUESTIONS)) {
  questions.forEach(({ q, model }, i) => { for (const dir of ['coach-audio', 'us-coach-audio', 'gb-coach-audio']) { small[dir].push(`${level}-${i + 1}-question.mp3`); small[dir].push(`${level}-${i + 1}-model.mp3`); } });
}
for (const { stage } of PRON_STAGES) for (const dir of ['coach-audio', 'us-coach-audio', 'gb-coach-audio']) small[dir].push(`stage-${stage}.mp3`);
const manifest = JSON.parse(readFileSync(new URL('../public/voice/manifest.json', import.meta.url)));
for (const e of manifest) if (e.k) { small['voice'].push(e.f); small['gb-voice'].push(e.f); }
for (const [dir, files] of Object.entries(small)) {
  if (!files.length) { fail(`${dir}: no files expected?`); continue; }
  for (const f of files) mp3ok(fileURLToPath(new URL(`../public/${dir}/${f}`, import.meta.url)));
}
console.log(`${scenes.length} scenes x2 varieties and ${Object.values(small).flat().length} small files checked, ${failures} failures.`);
process.exit(failures ? 1 : 0);
