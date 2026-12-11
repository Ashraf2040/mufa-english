// Offline generation for lesson scene dialogues (Learn tab lessons, all
// skills except Reading, whose narration already ships in
// public/reading-audio). Same vetted pipeline and voices as
// generate-dialogue-audio.mjs: Node 22.15+, Python 3, eSpeak NG and ffmpeg.
// Adds one MP3 per lesson to public/dialogue-audio and merges the lesson
// cue times into app/data/dialogueAudio.json without touching the existing
// Real Life entries. Lesson ids double as scene ids in DialoguePlayer.
import { registerHooks } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const { LESSONS } = await import('../app/data/content.js');
const RATE_FIRST = '128', RATE_SECOND = '138';
const GAP_SAMPLES = 15435, PAD_START = 7718, PAD_END = 9923; // 0.70s between turns, 0.35s lead-in, 0.45s tail at 22050 Hz
// Scene ids must be URL-safe (DialoguePlayer builds /dialogue-audio/<id>.mp3);
// Real Life lesson ids contain spaces, so slugify the same way page.js does.
const sceneIdFor = (id) => id.replace(/[^a-zA-Z0-9-]+/g, '-');
const jobs = LESSONS
  .filter((l) => l.skill !== 'Reading')
  .map((l) => [sceneIdFor(l.id), l.script]);
if (!jobs.length) throw new Error('No lesson scenes found');
if (new Set(jobs.map(([id]) => id)).size !== jobs.length) throw new Error('Duplicate lesson ID');
const out = fileURLToPath(new URL('../public/dialogue-audio/', import.meta.url));
const cues = fileURLToPath(new URL('../app/data/dialogueAudio.json', import.meta.url));
mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'mufa-lesson-audio-'));
try {
  const r = spawnSync('python3', ['-c', `
import json, os, re, subprocess, sys, wave
from pathlib import Path
out, cues, temp = map(Path, sys.argv[1:4]); sample = temp / 'line.wav'; complete = temp / 'scene.wav'
rate_first, rate_second, gap, pad_start, pad_end = sys.argv[4], sys.argv[5], int(sys.argv[6]), int(sys.argv[7]), int(sys.argv[8])
espeak = [os.environ.get('ESPEAK_COMMAND', 'espeak-ng')]
if os.environ.get('ESPEAK_DATA_PATH'): espeak.append('--path=' + os.environ['ESPEAK_DATA_PATH'])
manifest = json.loads(cues.read_text())
before = len(manifest)
for scene, lines in json.load(sys.stdin):
    if not re.fullmatch(r'[a-zA-Z0-9-]+', scene) or not lines: raise ValueError('Invalid scene ' + scene)
    if scene in manifest: raise ValueError('Scene already has audio: ' + scene)
    speakers = list(dict.fromkeys(line['who'] for line in lines)); timings = []; frames = pad_start
    with wave.open(str(complete), 'wb') as whole:
        whole.setparams((1, 2, 22050, 0, 'NONE', 'not compressed'))
        whole.writeframes(bytes(2 * pad_start))
        for idx, line in enumerate(lines):
            first = speakers.index(line['who']) % 2 == 0
            subprocess.run(espeak + ['-v', 'en-GB-x-rp+f3' if first else 'en-GB-x-rp+m3', '-s', rate_first if first else rate_second, '-w', str(sample), '--', line['text']], check=True)
            with wave.open(str(sample), 'rb') as spoken:
                assert (spoken.getnchannels(), spoken.getsampwidth(), spoken.getframerate()) == (1, 2, 22050)
                timings.append(round(frames / 22050, 4)); n = spoken.getnframes()
                tail = gap if idx + 1 < len(lines) else pad_end
                whole.writeframes(spoken.readframes(n)); whole.writeframes(bytes(2 * tail)); frames += n + tail
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(complete),'-af','highpass=f=80,lowpass=f=7800,afftdn=nr=8:nf=-28,loudnorm=I=-18:TP=-2:LRA=11','-ar','24000','-c:a','libmp3lame','-b:a','56k',str(out / (scene + '.mp3'))], check=True)
    manifest[scene] = timings
cues.write_text(json.dumps(manifest, separators=(',', ':')) + '\\n')
print(f'Generated {len(manifest) - before} lesson audio scenes (total {len(manifest)}).')
`, out, cues, dir, RATE_FIRST, RATE_SECOND, String(GAP_SAMPLES), String(PAD_START), String(PAD_END)], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`Lesson audio generation failed (${r.status})`);
} finally { rmSync(dir, { recursive: true, force: true }); }
