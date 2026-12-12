// Generate browser-ready audio for original MUFA scripts. Requires Festival
// Lite shared libraries, Python 3, and FFmpeg. No network or learner data.
import { IELTS_LISTENING } from '../app/data/ieltsListening.js';
import { spawnSync } from 'node:child_process';
const script = String.raw`
import ctypes as C, json, pathlib, re, subprocess, sys, tempfile, wave
lib=C.CDLL('libflite.so.1'); lib.flite_init()
lib.flite_text_to_speech.argtypes=[C.c_char_p,C.c_void_p,C.c_char_p]; lib.flite_text_to_speech.restype=C.c_float
voices=[]
for name in ['slt','rms','awb']:
  register=getattr(C.CDLL('libflite_cmu_us_'+name+'.so.1'),'register_cmu_us_'+name)
  register.argtypes=[C.c_char_p]; register.restype=C.c_void_p
  voices.append(register(None))
out=pathlib.Path('public/ielts-audio'); out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as d:
  d=pathlib.Path(d)
  for part in json.load(sys.stdin):
    speakers=list(dict.fromkeys(line['who'] for line in part['lines']))
    tmp=d/'part.wav'; clip=d/'line.wav'
    with wave.open(str(tmp),'wb') as mix:
      mix.setparams((1,2,16000,0,'NONE','not compressed'))
      for line in part['lines']:
        text=line['text'].replace('—',', ').replace('’',"'").replace('café','cafe')
        text=re.sub(r'\b(?:[A-Z]-){2,}[A-Z]\b',lambda m: ', '.join(m.group().split('-')),text)
        text=text.replace('p.m.','P M').replace('2018','twenty eighteen').replace('2022','twenty twenty-two')
        if lib.flite_text_to_speech(text.encode(),voices[speakers.index(line['who'])],str(clip).encode()) <= 0: raise RuntimeError(text)
        with wave.open(str(clip),'rb') as src:
          assert (src.getnchannels(),src.getsampwidth(),src.getframerate())==(1,2,16000)
          mix.writeframes(src.readframes(src.getnframes()))
          mix.writeframes(bytes(10000))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(tmp),'-c:a','libmp3lame','-b:a','64k',str(out/('part-'+str(part['part'])+'.mp3'))],check=True)
`;
const proc=spawnSync('python3',['-c',script],{input:JSON.stringify(IELTS_LISTENING),stdio:['pipe','inherit','inherit']});
if(proc.error || proc.status !== 0) throw proc.error || new Error('Audio generation failed');
