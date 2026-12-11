// Requires Node 22.15+, Python 3, libflite1 and ffmpeg with MP3 encoding.
// Generate only published Reading curriculum; no user data or network requests.
import { registerHooks } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { LESSONS, COACH_QUESTIONS, PRON_STAGES } = await import('../app/data/content.js');
const root = new URL('../public/', import.meta.url);
for (const dir of ['reading-audio/', 'coach-audio/']) mkdirSync(new URL(dir, root), { recursive: true });
const jobs = [];
for (const { id, skill, script } of LESSONS) {
  if (skill !== 'Reading') continue;
  if (!/^[A-C][12]-Reading-\d+$/.test(id) || !script.length || script.some(line => !line.text.trim())) {
    throw new Error(`Invalid reading lesson: ${id}`);
  }
  jobs.push([`reading-audio/${id}.mp3`, script.map(line => line.text).join('\n\n')]);
  if (script.length > 1) script.forEach(({ text }, i) => jobs.push([`reading-audio/${id}-${i + 1}.mp3`, text]));
}
for (const [level, questions] of Object.entries(COACH_QUESTIONS)) {
  if (!/^[A-C][12]$/.test(level)) throw new Error(`Invalid coach level: ${level}`);
  questions.forEach(({ q, model }, i) => {
    jobs.push([`coach-audio/${level}-${i + 1}-question.mp3`, q], [`coach-audio/${level}-${i + 1}-model.mp3`, model]);
  });
}
for (const { stage, text } of PRON_STAGES) jobs.push([`coach-audio/stage-${stage}.mp3`, text]);
if (new Set(jobs.map(([name]) => name)).size !== jobs.length) throw new Error('Duplicate reading audio ID');
const work = mkdtempSync(join(tmpdir(), 'mufa-reading-'));
try {
  const result = spawnSync('python3', ['-c', `
import ctypes as c, json, os, subprocess, sys
from pathlib import Path
work, out = map(Path, sys.argv[1:])
flite = c.CDLL('libflite.so.1')
slt = c.CDLL('libflite_cmu_us_slt.so.1')
flite.flite_init()
slt.register_cmu_us_slt.argtypes = [c.c_char_p]
slt.register_cmu_us_slt.restype = c.c_void_p
voice = slt.register_cmu_us_slt(None)
if not voice: raise RuntimeError('Flite SLT voice unavailable')
flite.flite_text_to_speech.argtypes = [c.c_char_p, c.c_void_p, c.c_char_p]
flite.flite_text_to_speech.restype = c.c_float
wav = work / 'reading.wav'
for name, text in json.load(sys.stdin):
    if flite.flite_text_to_speech(text.encode(), voice, os.fsencode(wav)) <= 0:
        raise RuntimeError('No audio generated for ' + name)
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','atempo=0.90','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','40k',str(out/name)], check=True)
`, work, decodeURIComponent(root.pathname)], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'] });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Reading audio generation failed (${result.status})`);
  console.log(`Generated ${jobs.length} Reading and Coach recordings.`);
} finally { rmSync(work, { recursive: true, force: true }); }
