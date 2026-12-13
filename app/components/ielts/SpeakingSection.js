'use client';
import { useEffect, useRef, useState } from 'react';
import { IELTS_SPEAKING as bank } from '../../data/ieltsSpeaking';
import { Countdown } from './shared';
import SpeakingAiPanel from './SpeakingAiPanel';

const prompts = [
  ...bank.part1.questions.map(q=>({...q,part:1})),
  {id:'cue',part:2, q:bank.part2.card.title, points:bank.part2.card.points},
  {...bank.part2.followUp, part:2},
  ...bank.part3.questions.map(q=>({...q,part:3})),
];
export default function SpeakingSection({mode,onComplete,onExit,aiEnabled}) {
  const mock=mode==='mock';
  const [i,setI]=useState(0), [phase,setPhase]=useState('idle'), [error,setError]=useState('');
  const [results,setResults]=useState({}), [review,setReview]=useState(false);
  const session=useRef(null), mounted=useRef(false);
  const resources=useRef([]);
  const prompt=prompts[i];
  function dispose() {
    const item=session.current; session.current=null;
    if (!item) return;
    if (item.rec) { item.rec.ondataavailable=item.rec.onstop=item.rec.onerror=null; if(item.rec.state!=='inactive') item.rec.stop(); }
    item.stream?.getTracks().forEach(t=>t.stop());
  }
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;dispose();resources.current.forEach(url=>URL.revokeObjectURL(url));};},[]);
  async function record() {
    if(session.current) return;
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {setError('Recording is unavailable on this browser. You can still speak aloud without recording.'); return;}
    const item={}; session.current=item; setPhase('opening'); setError('');
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(session.current!==item || !mounted.current) {stream.getTracks().forEach(t=>t.stop()); return;}
      item.stream=stream;
      const rec=new MediaRecorder(stream); item.rec=rec;
      const chunks=[];
      rec.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      rec.onstop=()=>{
        if(session.current!==item) return;
        dispose(); setPhase('idle');
        if(!chunks.length){setError('No recording was captured. Try again or answer aloud without recording.'); return;}
        const blob=new Blob(chunks,{type:rec.mimeType});
        const url=URL.createObjectURL(blob); resources.current.push(url);
        setResults(prev=>({...prev,[prompt.id]:{url,blob}}));
      };
      rec.onerror=()=>{dispose();setPhase('idle');setError('The microphone stopped. Try again or answer aloud without recording.');};
      rec.start();setPhase('record');
    } catch {if(session.current===item){dispose(); setPhase('idle');setError('Microphone unavailable. Check permission or answer aloud without recording.');}}
  }
  function stop(){const rec=session.current?.rec;if(rec?.state==='recording'){setPhase('stopping');rec.stop();}}
  const recordings = prompts.flatMap(q => results[q.id] ? [{id:q.id,label:q.q,blob:results[q.id].blob}] : []);
  function next(){dispose();setPhase('idle');setError('');window.scrollTo(0,0); if(i+1<prompts.length)setI(i+1);else if(mock) onComplete(recordings);else setReview(true);}
  if(review) return <><div className="card"><h2>Speaking practice review</h2><p>Listen to your answer and check: did you extend it with reasons or examples? Were your words and sentences clear? Listen for pauses, stress and intelligibility. {aiEnabled ? 'The AI check below does not grade IELTS criteria.' : 'MUFA does not grade these criteria.'}</p>{prompts.filter(q=>results[q.id]).map(q=><div key={q.id}><p>{q.q}</p><audio controls src={results[q.id].url} /></div>)}</div>{aiEnabled && <SpeakingAiPanel recordings={recordings}/>}<button className="btn block" onClick={onExit}>Back to IELTS Preparation</button></>;
  const busy=['opening','record','stopping'].includes(phase);
  return <div className="card">
    <h3>Speaking: Part {prompt.part} of 3</h3><div className="small">Prompt {i+1} of {prompts.length}</div>
    <p><strong>{prompt.q}</strong></p>{prompt.points && <ul>{prompt.points.map(p=><li key={p}>{p}</li>)}</ul>}
    <p className="muted">Speak out loud. Record only if you want playback{aiEnabled ? ' or optional AI feedback' : ''}. Recordings are never uploaded or saved. If a child is practising, ask a parent before recording.</p>
    {prompt.points && <button className="btn ghost btn-sm" disabled={phase!=='idle'} onClick={()=>setPhase('prep')}>Start 1-minute preparation</button>}
    {phase==='prep' && <Countdown seconds={60} active onEnd={()=>setPhase('idle')} />}
    {phase==='record' && <><Countdown seconds={prompt.points?120:90} active onEnd={stop}/><button className="btn btn-sm" onClick={stop}>Stop recording</button></>}
    {phase==='idle' && <button className="btn btn-sm" onClick={record}>Record my answer</button>}
    {phase==='opening' && <button className="btn ghost btn-sm" onClick={()=>{dispose();setPhase('idle');}}>Cancel microphone request</button>}
    {results[prompt.id] && !busy && <p><audio controls aria-label="Play back your answer" src={results[prompt.id].url} style={{maxWidth:'100%'}} /></p>}
    {error && <p className="error" role="alert">{error}</p>}
    <button className="btn block" disabled={busy || phase==='prep'} onClick={next}>{i+1<prompts.length?'Next prompt':'Finish Speaking'}</button>
  </div>;
}
