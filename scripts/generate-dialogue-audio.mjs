// Offline generation for the public Real Life curriculum. Node 22.15+,
// Python 3, eSpeak NG and ffmpeg; the app ships only MP3s and cue times.
import { registerHooks } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); }
  catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.js', context);
    throw e;
  }
} });
const { CONVERSATIONS, SITUATIONS } = await import('../app/data/content.js');
const jobs = Object.entries(CONVERSATIONS).flatMap(([level, scenes]) => [
  ...scenes.map(({id, lines}) => [id, lines]),
  ...SITUATIONS[level].map(({lines}, i) => [`situation-${level}-${i + 1}`, lines]),
]);
if (new Set(jobs.map(([id]) => id)).size !== jobs.length) throw new Error('Duplicate scene ID');
const out = fileURLToPath(new URL('../public/dialogue-audio/', import.meta.url));
const cues = fileURLToPath(new URL('../app/data/dialogueAudio.json', import.meta.url));
mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'mufa-dialogue-'));
try {
  const r = spawnSync('python3', ['-c', `
import json, os, re, subprocess, sys, wave
from pathlib import Path
out, cues, temp = map(Path, sys.argv[1:]); sample = temp / 'line.wav'; complete = temp / 'scene.wav'
espeak = [os.environ.get('ESPEAK_COMMAND', 'espeak-ng')]
if os.environ.get('ESPEAK_DATA_PATH'): espeak.append('--path=' + os.environ['ESPEAK_DATA_PATH'])
manifest = {}
for scene, lines in json.load(sys.stdin):
    if not re.fullmatch(r'[a-zA-Z0-9-]+', scene) or not lines: raise ValueError('Invalid scene ' + scene)
    speakers = list(dict.fromkeys(line['who'] for line in lines)); timings = []; frames = 0
    with wave.open(str(complete), 'wb') as whole:
        whole.setparams((1, 2, 22050, 0, 'NONE', 'not compressed'))
        for line in lines:
            first = speakers.index(line['who']) % 2 == 0
            subprocess.run(espeak + ['-v', 'en-GB-x-rp+f3' if first else 'en-GB-x-rp+m3', '-s', '137' if first else '146', '-w', str(sample), '--', line['text']], check=True)
            with wave.open(str(sample), 'rb') as spoken:
                assert (spoken.getnchannels(), spoken.getsampwidth(), spoken.getframerate()) == (1, 2, 22050)
                timings.append(round(frames / 22050, 4)); n = spoken.getnframes()
                whole.writeframes(spoken.readframes(n)); whole.writeframes(bytes(2 * 2205)); frames += n + 2205
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(complete),'-ar','24000','-c:a','libmp3lame','-b:a','40k',str(out / (scene + '.mp3'))], check=True)
    manifest[scene] = timings
cues.write_text(json.dumps(manifest, separators=(',', ':')) + '\\n')
print(f'Generated {len(manifest)} Real Life audio scenes.')
`, out, cues, dir], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`Dialogue audio generation failed (${r.status})`);
} finally { rmSync(dir, { recursive: true, force: true }); }
