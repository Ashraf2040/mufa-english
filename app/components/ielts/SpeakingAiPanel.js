'use client';
import { useEffect, useRef, useState } from 'react';

const enginePath = '/api/ielts/assets/v1/speaking-worker.mjs';

// Browser-only Web Audio: decode locally, downmix and resample for the model.
async function decode(blob) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !window.OfflineAudioContext || blob.size > 20 * 1024 * 1024) throw Error('unsupported_audio');
  const input = new Audio();
  try {
    const source = await input.decodeAudioData(await blob.arrayBuffer());
    if (!Number.isFinite(source.duration) || source.duration > 125) throw Error('long_audio');
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(source.duration * 16000)), 16000);
    const node = offline.createBufferSource();
    node.buffer = source;
    node.connect(offline.destination);
    node.start();
    const mono = await offline.startRendering();
    return new Float32Array(mono.getChannelData(0));
  } finally { await input.close().catch(() => {}); }
}

export default function SpeakingAiPanel({ recordings }) {
  const [selected, setSelected] = useState(0);
  const [feedback, setFeedback] = useState({});
  const [status, setStatus] = useState('');
  const [warning, setWarning] = useState('');
  const run = useRef(null);

  function dispose() {
    const job = run.current;
    run.current = null;
    if (job) {
      clearTimeout(job.timeout);
      job.worker?.terminate();
    }
  }
  useEffect(() => dispose, []);

  const choice = recordings[selected];
  const result = feedback[selected];
  function cancel() { dispose(); setStatus(''); setWarning(''); }
  function clear() { cancel(); setFeedback({}); }

  async function start(kind) {
    if (!choice || run.current) return;
    setStatus(kind === 'transcribe' ? 'Preparing this recording on your device…' : 'Preparing the grammar check on your device…');
    setWarning('');
    const index = selected;
    const job = {};
    run.current = job;
    const fail = (message) => {
      if (run.current !== job) return;
      dispose(); setStatus(''); setWarning(message);
    };
    const unsupported = 'Private AI could not run on this device. No answer was uploaded. Try again on Wi-Fi or use playback and human review.';
    job.timeout = setTimeout(() => fail(unsupported), 180000);
    try {
      if (!window.isSecureContext || !window.Worker || !window.WebAssembly) throw Error('unsupported_device');
      const pcm = kind === 'transcribe' ? await decode(choice.blob) : null;
      if (run.current !== job) return;
      const worker = new Worker(enginePath, { type: 'module' });
      job.worker = worker;
      worker.onerror = () => fail(unsupported);
      worker.onmessageerror = () => fail(unsupported);
      worker.onmessage = ({ data }) => {
        if (run.current !== job) return;
        if (data.kind === 'status') { setStatus(data.value); return; }
        if (data.kind === 'error') { fail(unsupported); return; }
        if (data.kind !== 'done') return;
        dispose(); setStatus('');
        if (kind === 'transcribe') {
          if (!data.value) { setWarning('Not enough clear speech was recognised for feedback. Listen back and try recording a longer, clearer answer. No score was assigned.'); return; }
          setFeedback(prev => ({ ...prev, [index]: data.value }));
        } else {
          setFeedback(prev => ({ ...prev, [index]: { ...prev[index], grammar: data.value, grammarChecked: true } }));
        }
      };
      if (pcm) worker.postMessage({ kind, pcm }, [pcm.buffer]);
      else worker.postMessage({ kind, text: result.text });
    } catch { fail(unsupported); }
  }

  return <section className="card" aria-label="Private AI Speaking feedback">
    <span className="pill">Optional · On your device</span>
    <h3>AI Speaking feedback</h3>
    <p>See what the AI heard and get a grammar suggestion. Audio and feedback stay on this device for this session. Children should ask a parent before using this.</p>
    <p className="muted">AI can mishear or change what you meant. It does not grade pronunciation or give a Speaking Band.</p>
    {!recordings.length && <p>No answers were recorded. Record an answer to use AI feedback, or practise aloud without it.</p>}
    {!!recordings.length && <>
      <p className="small">Use Wi-Fi for the downloads: about 66 MB for transcription and 98 MB more for optional grammar. Only models are downloaded. They may be downloaded again for another check.</p>
      <label style={{display:'block'}}>Recording
        <select className="input" value={selected} disabled={!!status} onChange={e=>{setSelected(Number(e.target.value));setWarning('');}} style={{width:'100%',minWidth:0}}>
          {recordings.map((item,i)=><option key={item.id ?? i} value={i}>Answer {i+1}</option>)}
        </select>
      </label>
      {choice && <p className="small" style={{overflowWrap:'anywhere'}}>{choice.label}</p>}
      {!status && !result && <button className="btn btn-sm" style={{marginTop:10}} onClick={()=>start('transcribe')}>Check this answer privately</button>}
      {status && <div role="status" aria-live="polite"><p>{status}</p><button className="btn ghost btn-sm" onClick={cancel}>Cancel AI check</button></div>}
      {warning && <p role="alert">{warning}</p>}
      {result && <>
        <h4>What the model heard</h4>
        <p style={{overflowWrap:'anywhere'}}>{result.text}</p>
        <p className="small">{Math.round(result.seconds)} seconds from first to last detected sound{result.pace === null ? '' : ` · about ${result.pace} recognised words per minute`} · {result.pauses} quiet {result.pauses===1?'gap':'gaps'} of about a second or longer. Check against playback: noise and misheard words can change these figures.</p>
        {!status && !result.grammarChecked && <button className="btn btn-sm" onClick={()=>start('grammar')}>Suggest a grammar correction</button>}
        {result.grammarChecked && (result.grammar ? <div className="notice" aria-label="Suggested grammar correction"><p><b>Model’s transcript:</b> {result.grammar.source}</p><p><b>Suggested rewrite:</b> {result.grammar.rewritten}</p><p className="small">Use this only if it preserves what you meant. Listen first in case the transcript is wrong.</p></div> : <p>No reliable rewrite was shown for this sample. That does not mean the answer was error-free.</p>)}
      </>}
      {Object.keys(feedback).length > 0 && <button className="btn ghost btn-sm" style={{marginTop:10}} onClick={clear}>Clear AI feedback</button>}
    </>}
  </section>;
        }
