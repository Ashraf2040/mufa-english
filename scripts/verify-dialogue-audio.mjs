// Post-generation invariant check: every dialogue scene in the app has a
// matching MP3 and cue list, and every cue list matches its script length —
// exactly the condition DialoguePlayer needs to take the recorded path.
import { registerHooks } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { LESSONS, CONVERSATIONS, SITUATIONS } = await import('../app/data/content.js');
const cues = (await import('../app/data/dialogueAudio.json', { with: { type: 'json' } })).default;
const scenes = [];
for (const [level, list] of Object.entries(CONVERSATIONS)) {
  for (const c of list) scenes.push([c.id, c.lines.length]);
  SITUATIONS[level].forEach((s, i) => scenes.push([`situation-${level}-${i + 1}`, s.lines.length]));
}
for (const l of LESSONS) if (l.skill !== 'Reading') scenes.push([l.id.replace(/[^a-zA-Z0-9-]+/g, '-'), l.script.length]);
let failures = 0;
const fail = (msg) => { console.log('FAIL ' + msg); failures++; };
for (const [id, n] of scenes) {
  const c = cues[id];
  if (!c) { fail(`${id}: no cue entry`); continue; }
  if (c.length !== n) { fail(`${id}: ${c.length} cues for ${n} lines`); continue; }
  for (let i = 1; i < c.length; i++) if (!(c[i] > c[i - 1])) fail(`${id}: cues not increasing at ${i}`);
  const mp3 = fileURLToPath(new URL(`../public/dialogue-audio/${id}.mp3`, import.meta.url));
  if (!existsSync(mp3)) fail(`${id}: mp3 missing`);
  else if (statSync(mp3).size < 5000) fail(`${id}: mp3 suspiciously small (${statSync(mp3).size})`);
}
console.log(`${scenes.length} scenes checked, ${failures} failures.`);
process.exit(failures ? 1 : 0);
