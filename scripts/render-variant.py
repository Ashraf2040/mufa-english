"""Offline MP3 generation for one voice variety: Python 3, Piper TTS 1.9.1,
FFmpeg and Node 22.15+.
Run: python3 scripts/render-variant.py /path/to/model.onnx /path/to/staging jobs.json
jobs.json: [{"out": "us-phonics-audio/sound-1.mp3", "text": "...",
             "speaker": 18, "length_scale": 1.3, "bitrate": "40k"}, ...]
Rerun with the same staging path to resume; publish files only after complete.
"""
import argparse, hashlib, json, pathlib, re, subprocess, tempfile, wave
from importlib.metadata import version
from piper_tts import PiperVoice, SynthesisConfig

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('model', type=pathlib.Path)
parser.add_argument('staging', type=pathlib.Path)
parser.add_argument('jobs', type=pathlib.Path)
parser.add_argument('--limit', type=int, default=0)
args = parser.parse_args()
if version('piper-tts') != '1.9.1':
    raise SystemExit('Expected Piper TTS 1.9.1')
jobs = json.loads(args.jobs.read_text())
outs = [j['out'] for j in jobs]
if len(set(outs)) != len(outs):
    raise SystemExit('Duplicate output names')
for j in jobs:
    if not re.fullmatch(r'[a-zA-Z0-9./-]+', j['out']) or not j['text'].strip():
        raise SystemExit('Invalid job ' + json.dumps(j)[:120])
identity = hashlib.sha256(pathlib.Path(__file__).read_bytes() + args.jobs.read_bytes() + args.model.read_bytes()[:0]).hexdigest()
identity = hashlib.sha256(pathlib.Path(__file__).read_bytes() + args.jobs.read_bytes()).hexdigest()
out = args.staging
out.mkdir(parents=True, exist_ok=True)
checkpoint = out/'progress.json'
state = json.loads(checkpoint.read_text()) if checkpoint.exists() else {'identity': identity, 'done': []}
if state['identity'] != identity:
    raise SystemExit('Renderer or jobs changed; use a fresh staging directory')
done = set(state['done'])
voice = PiperVoice.load(args.model)
r = 22050
count = 0

def save_json(path, payload):
    tmp = path.with_suffix('.partial')
    tmp.write_text(json.dumps(payload, separators=(',', ':')) + '\n')
    tmp.replace(path)

with tempfile.TemporaryDirectory() as folder:
    wav = pathlib.Path(folder)/'line.wav'
    for j in jobs:
        rel = j['out']
        mp3 = out/rel
        if rel in done and mp3.is_file():
            continue
        if args.limit and count >= args.limit:
            break
        cfg = SynthesisConfig(speaker_id=j.get('speaker'), length_scale=j.get('length_scale', 1.3), noise_scale=.18, noise_w_scale=.23)
        chunks = list(voice.synthesize(j['text'], cfg))
        assert chunks and all(c.sample_rate == r and c.sample_channels == 1 for c in chunks)
        pcm = b''.join(c.audio_int16_bytes for c in chunks)
        assert len(pcm) > 0
        with wave.open(str(wav), 'wb') as w:
            w.setparams((1, 2, r, 0, 'NONE', 'not compressed'))
            w.writeframes(pcm)
        mp3.parent.mkdir(parents=True, exist_ok=True)
        tmp = mp3.with_suffix('.partial.mp3')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(wav), '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', j.get('bitrate', '40k'), str(tmp)], check=True)
        tmp.replace(mp3)
        done.add(rel)
        state['done'] = sorted(done)
        save_json(checkpoint, state)
        count += 1
        if count % 25 == 0:
            print(f'{len(done)}/{len(jobs)} rendered', flush=True)
print(f'{len(done)}/{len(jobs)} rendered in {out}', flush=True)
