from pathlib import Path
import argparse,hashlib,json,subprocess,tempfile,wave
from importlib.metadata import version
from piper_tts import PiperVoice,SynthesisConfig
p=argparse.ArgumentParser(description='Render original MUFA IELTS scripts with pinned British dialogue voices.')
p.add_argument('model',type=Path)
p.add_argument('out',type=Path,help='Empty staging directory; never writes to production assets directly')
args=p.parse_args(); model=args.model.resolve(); root=args.out.resolve(); root.mkdir(parents=True,exist_ok=True)
if any(root.iterdir()): raise SystemExit('Choose an empty staging directory')
if version('piper-tts')!='1.9.1': raise SystemExit('Expected Piper TTS 1.9.1')
config=Path(str(model)+'.json'); ids=json.loads(config.read_text())['speaker_id_map']
repo=Path(__file__).resolve().parents[1]
source="import {IELTS_LISTENING} from './app/data/ieltsListening.js'; console.log(JSON.stringify(IELTS_LISTENING));"
scenes=json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=repo))
assert hashlib.sha256(model.read_bytes()).hexdigest()=='fc3d92d266b1a6c03af2a38215e0eee430ca7fb360f641d7c3dcb17c7670c0f3'
assert hashlib.sha256(config.read_bytes()).hexdigest()=='8cc5a7678bf893c35cb6fde5d0812fb7e2b63e1eef54db250afd525277471f2d'
voice=PiperVoice.load(model)
roles={'Receptionist':'p226','Sara':'p225','Manager':'p232','Dr. Hall':'p226','Lina':'p225','Omar':'p229','Lecturer':'p229'}
R=22050
for part in scenes:
 n=part['part']; out=root/f'part-{n}.mp3'; tmp=root/f'part-{n}.wav'; marks=[]
 with wave.open(str(tmp),'wb') as w:
  w.setparams((1,2,R,0,'NONE','not compressed'))
  w.writeframes(bytes(round(.28*R)*2))
  for i,line in enumerate(part['lines']):
   t=line['text'].replace('Flat 3, 24','Flat three, twenty-four').replace('2018','twenty eighteen').replace('2022','twenty twenty-two').replace('p.m.','P M')
   speaker=roles[line['who']]
   cfg=SynthesisConfig(speaker_id=ids[speaker],length_scale=1.22 if speaker=='p225' else 1.2,noise_scale=.35,noise_w_scale=.28)
   chunks=list(voice.synthesize(t,cfg)); assert chunks and all(c.sample_rate==R and c.sample_channels==1 for c in chunks)
   start=w.getnframes()/R
   w.writeframes(bytes(round(.27*R)*2).join(c.audio_int16_bytes for c in chunks))
   marks.append({'start':start,'end':w.getnframes()/R,'who':line['who'],'text':line['text']})
   w.writeframes(bytes(round([.42,.56,.44,.56,.47,.32][(i-12)%6]*R)*2))
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(tmp),'-af',('atempo=0.857,' if n==2 else '')+'loudnorm=I=-18:TP=-2:LRA=9','-ar','24000','-c:a','libmp3lame','-b:a','80k',str(out)],check=True)
 tmp.unlink()
 print(n,round(marks[-1]['end'],1),flush=True)
