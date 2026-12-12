'use client';
import { useRef, useState } from 'react';
import { IELTS_LISTENING } from '../../data/ieltsListening';
import { gradeObjective, answersToList } from '../../lib/ieltsScore';
import { Countdown, QuestionCard } from './shared';

export default function ListeningSection({mode, partIndex, onComplete, onExit}) {
  const mock = mode === 'mock';
  const [pi,setPi] = useState(partIndex ?? 0);
  const part = IELTS_LISTENING[pi];
  const [answers,setAnswers] = useState({});
  const [status,setStatus] = useState('ready');
  const [error,setError] = useState('');
  const [review,setReview] = useState(null);
  const [checking,setChecking] = useState(false);
  const audio = useRef(null);
  const playing = status === 'playing';
  const played = status === 'played';
  function play() {
    const media = audio.current;
    if (!media || playing || (mock && played)) return;
    setError(''); setStatus('playing');
    media.currentTime = 0;
    media.play().catch(() => broken());
  }
  function broken() {
    setStatus('ready'); setError('Audio could not play. Check the connection and try again. The part has not been marked as heard.');
  }
  function next() {
    if (pi === 3) onComplete(answersToList(answers));
    else { setPi(pi+1); setStatus('ready'); window.scrollTo(0,0); }
  }
  function ended() { setStatus('played'); if(mock && pi===3) setChecking(true); }
  return <div>
    <div className="card">
      <h3>Listening: Part {part.part} of 4</h3>
      <p>{part.context}</p>
      <p className="muted">{mock ? 'Read the questions first. Each part plays once. In the mock, preview each part before you play it. After Part 4, you have up to two minutes to check answers across all four parts.' : 'Replay the recording as needed. This material also appears in the mock.'} Original audio voiced by synthetic speakers. For gaps, enter the missing word or number; times may also be written in words.</p>
      {!checking && <audio ref={audio} key={pi} preload="auto" src={`/ielts-audio/part-${part.part}.mp3`} onEnded={ended} onError={broken} />}
      {(!checking && (!mock || !played)) && <button className="btn btn-sm" disabled={playing} onClick={play}>{playing ? 'Playing…' : played ? 'Play again' : 'Play the recording'}</button>}
      {mock && played && <p role="status">Recording finished.</p>}
      {checking && <Countdown seconds={120} active onEnd={()=>onComplete(answersToList(answers))} />}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
    {checking && <div className="card"><h3>Review any Listening part</h3>{IELTS_LISTENING.map(({part},i)=><button key={part} className={`btn btn-sm ${pi===i?'':'ghost'}`} aria-pressed={pi===i} onClick={()=>setPi(i)}>Part {part}</button>)}</div>}
    {part.questions.map((q,i) => <QuestionCard key={q.id} n={pi*10+i+1} q={q} value={answers[q.id]} onChange={v=>setAnswers(a=>({...a,[q.id]:v}))} locked={!!review} verdict={review?.results[i]} />)}
    {mock ? <button className="btn block" disabled={!played} onClick={checking?()=>onComplete(answersToList(answers)):next}>{checking ? 'Finish Listening' : `Continue to Part ${pi+2}`}</button> : review ? <div className="card">
      <h3>{review.raw} of {review.total} correct</h3>
      <details><summary>Read the transcript</summary>{part.lines.map((l,i)=><p key={i}><b>{l.who}:</b> {l.text}</p>)}</details>
      <button className="btn block" onClick={onExit}>Back to IELTS Preparation</button>
    </div> : <button className="btn block" disabled={!played} onClick={()=>setReview(gradeObjective([part],answersToList(answers)))}>Check answers</button>}
  </div>;
}
