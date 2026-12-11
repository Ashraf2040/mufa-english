// Node 22.15+, eSpeak NG and ffmpeg. Only the public curriculum is used.
import { registerHooks } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { PHONICS } = await import('../app/data/content.js');
const { SOUNDS } = await import('../app/data/phonics44.js');
const { PATTERNS, VOWEL_AUDIO_WORDS } = await import('../app/data/wordPatterns.js');
const out = fileURLToPath(new URL('../public/phonics-audio/', import.meta.url));
mkdirSync(out, { recursive: true });
const jobs = [];
const phrase = (words) => words.join('. ') + '.';
const addWords = (name, words, voice = 'en-GB-x-rp', individual = true) => {
  jobs.push([name, phrase(words), voice]);
  if (individual) words.forEach((word, i) => jobs.push([`${name}-${i + 1}`, `${word}.`, voice]));
};
// This specific lesson teaches the traditional /ʊə/ value in tour/pure/poor.
// eSpeak's RP profile merges it with /ɔː/, as many modern speakers do.
SOUNDS.forEach(({ sym, words }, i) => addWords(`sound-${i + 1}`, words, sym === 'ʊə' ? 'en-GB' : undefined));
PATTERNS.forEach(({ id, words }) => addWords(`pattern-${id}`, words));
addWords('pattern-vowels', VOWEL_AUDIO_WORDS, undefined, false);
PHONICS.forEach(({ letter, word, sentence }) => jobs.push([`letter-${letter}`, `${letter}. ${word}. ${sentence}`, 'en-GB-x-rp']));
const temp = mkdtempSync(join(tmpdir(), 'mufa-phonics-'));
const wav = join(temp, 'sample.wav');
const run = (bin, args) => {
  const r = spawnSync(bin, args, { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${bin} failed (${r.status})`);
};
try {
  for (const [name, text, voice] of jobs) {
    if (!/^[a-zA-Z0-9-]+$/.test(name)) throw new Error('Invalid audio name');
    const data = process.env.ESPEAK_DATA_PATH;
    run(process.env.ESPEAK_COMMAND || 'espeak-ng', [...(data ? [`--path=${data}`] : []), '-v', voice, '-s', '124', '-w', wav, text]);
    run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k', join(out, `${name}.mp3`)]);
  }
  console.log(`Generated ${jobs.length} phonics recordings.`);
} finally { rmSync(temp, { recursive: true, force: true }); }
