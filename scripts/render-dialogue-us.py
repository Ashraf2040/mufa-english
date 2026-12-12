"""Offline MP3 generation of the American dialogue voices: Python 3, Piper
TTS 1.9.1, FFmpeg and Node 22.15+. Same pacing and publishing rules as the
British renderer (render-dialogue-vctk.py), with the LibriTTS US model
(trained from scratch on LibriTTS, CC BY 4.0).
Run: python3 scripts/render-dialogue-us.py /path/to/en_US-libritts_r-medium.onnx /path/to/staging --limit 20
Rerun with the same staging path to resume; publish files only after its full manifest exists.
"""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import tempfile
import wave
from importlib.metadata import version
from piper_tts import PiperVoice, SynthesisConfig

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('model', type=pathlib.Path)
parser.add_argument('staging', type=pathlib.Path)
parser.add_argument('--limit', type=int, default=0)
parser.add_argument('--only', default='', help='comma-separated scene ids to render (testing)')
args = parser.parse_args()
config = pathlib.Path(str(args.model) + '.json')
pins = ('9127a559e11603f10b366d1a20ac7426826081dbc521de4c2420c57728d73f0f',
        '2efdc6d7f954588b8180132cbd9b8001933fdd00932c92bc92fd0d2028a9eb3d')
for path, digest in zip((args.model, config), pins):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise SystemExit('Unexpected model/config hash, do not substitute other LibriTTS weights')
if version('piper-tts') != '1.9.1':
    raise SystemExit('Expected Piper TTS 1.9.1')
root = pathlib.Path(__file__).resolve().parent
jobs = json.loads(subprocess.check_output(['node', str(root/'dialogue-scenes.mjs')]))
if args.only:
    wanted = set(args.only.split(','))
    jobs = [j for j in jobs if j[0] in wanted]
    if len(jobs) != len(wanted):
        raise SystemExit('Unknown scene id in --only')
identity = hashlib.sha256(pathlib.Path(__file__).read_bytes() + json.dumps(jobs).encode()).hexdigest()
out = args.staging
out.mkdir(parents=True, exist_ok=True)
checkpoint = out/'progress.json'
state = json.loads(checkpoint.read_text()) if checkpoint.exists() else {'identity': identity, 'scenes': {}}
if state['identity'] != identity:
    raise SystemExit('Renderer or source changed; use a fresh staging directory')
scenes = state['scenes']
voice = PiperVoice.load(args.model)
sp = json.loads(config.read_text())['speaker_id_map']
r = 22050
count = 0

def save_json(path, payload):
    tmp = path.with_suffix('.partial')
    tmp.write_text(json.dumps(payload, separators=(',', ':')) + '\n')
    tmp.replace(path)

with tempfile.TemporaryDirectory() as folder:
    wav = pathlib.Path(folder)/'scene.wav'
    for sid, lines in jobs:
        assert re.fullmatch(r'[a-zA-Z0-9-]+', sid) and lines
        mp3 = out/(sid+'.mp3')
        if sid in scenes and mp3.is_file():
            continue
        if args.limit and count >= args.limit:
            break
        roles = list(dict.fromkeys(line['who'] for line in lines))
        n = round(.35*r)
        cues = []
        with wave.open(str(wav), 'wb') as w:
            w.setparams((1, 2, r, 0, 'NONE', 'not compressed'))
            w.writeframes(bytes(2*n))
            for idx, line in enumerate(lines):
                assert line['text'].strip()
                speaker = ['p7398', 'p5746', 'p2162', 'p1195'][roles.index(line['who']) % 4]
                cfg = SynthesisConfig(speaker_id=sp[speaker], length_scale=1.75, noise_scale=.18, noise_w_scale=.23)
                chunks = list(voice.synthesize(line['text'], cfg))
                assert chunks and all(c.sample_rate == r and c.sample_channels == 1 for c in chunks)
                pcm = bytes(2*round(.35*r)).join(c.audio_int16_bytes for c in chunks)
                assert len(pcm) > 0
                cues.append(round(n/r,4))
                tail = round((.8 if idx+1 < len(lines) else .45)*r)
                w.writeframes(pcm + bytes(2*tail))
                n += len(pcm)//2 + tail
        tmp = out/(sid+'.partial.mp3')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(wav), '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '56k', str(tmp)], check=True)
        tmp.replace(mp3)
        scenes[sid] = cues
        save_json(checkpoint, state)
        count += 1
if len(scenes) == len(jobs):
    save_json(out/'dialogueAudioUs.json', {sid:scenes[sid] for sid,_ in jobs})
print(f'{len(scenes)}/{len(jobs)} scenes in staging', flush=True)
