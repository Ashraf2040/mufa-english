'use client';
import { useState } from 'react';
import { IELTS_WRITING } from '../../data/ieltsWriting';
import { wordsOf, writingReview } from '../../lib/ieltsScore';
import { Countdown } from './shared';

function BarChart({ chart }) {
  const W = 320, H = 190, base = 160, top = 20;
  const max = 100;
  const barW = 22, groupW = (W - 45) / chart.rows.length;
  const colors = ['#0f766e', '#fb7185'];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 340, display: 'block', margin: '6px auto' }} role="img" aria-label={chart.title}>
      <text x={W / 2} y={12} textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--ink)">{chart.title}</text>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={30} x2={W - 6} y1={base - ((base - top) * v) / max} y2={base - ((base - top) * v) / max} stroke="#e2e8f0" strokeWidth="1" />
          <text x={26} y={base - ((base - top) * v) / max + 3} textAnchor="end" fontSize="8" fill="var(--muted)">{v}</text>
        </g>
      ))}
      {chart.rows.map((row, ri) => (
        <g key={row.label}>
          {row.values.map((v, si) => (
            <g key={si}>
              <rect x={30 + ri * groupW + si * (barW + 3) + 12} y={base - ((base - top) * v) / max} width={barW} height={((base - top) * v) / max} rx="2" fill={colors[si]} />
              <text x={30 + ri * groupW + si * (barW + 3) + 12 + barW / 2} y={base - ((base - top) * v) / max - 3} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--ink)">{v}</text>
            </g>
          ))}
          <text x={30 + ri * groupW + 12 + barW - 1.5} y={base + 12} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)">{row.label}</text>
        </g>
      ))}
      {chart.series.map((s, si) => (
        <g key={s}>
          <rect x={40 + si * 70} y={H - 12} width="9" height="9" rx="2" fill={colors[si]} />
          <text x={52 + si * 70} y={H - 4} fontSize="9" fill="var(--ink)">{s}</text>
        </g>
      ))}
    </svg>
  );
}

function TaskBox({ taskKey, task, text, setText, showGuidance }) {
  const words = wordsOf(text);
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h3 style={{ margin: 0 }}>{taskKey === 'task1' ? '✍️ Writing Task 1' : '✍️ Writing Task 2'}</h3>
      </div>
      <p style={{ fontSize: 14.5, lineHeight: 1.55, margin: '8px 0' }}>{task.prompt}</p>
      {task.chart ? <BarChart chart={task.chart} /> : null}
      {showGuidance && <details style={{ margin: '6px 0' }}>
        <summary className="muted" style={{ fontSize: 13, cursor: 'pointer' }}>How to approach this task ({task.minutes} min, {task.minWords}+ words)</summary>
        <ul className="muted" style={{ fontSize: 13, paddingLeft: 18 }}>{task.guidance.map((g, i) => <li key={i}>{g}</li>)}</ul>
      </details>}
      <textarea className="input" rows={taskKey === 'task1' ? 9 : 12} value={text} aria-label={`Writing ${taskKey === 'task1' ? 'Task 1' : 'Task 2'} answer`} maxLength={16000} spellCheck={showGuidance} autoCorrect={showGuidance ? 'on' : 'off'}
        onChange={(e) => setText(e.target.value)}
        placeholder={`Write here — at least ${task.minWords} words. Use Enter for paragraphs.`}
        style={{ fontFamily: 'inherit', lineHeight: 1.5 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 4 }}>
        <span className="muted">{words} word{words === 1 ? '' : 's'}</span>
        <span style={{ fontWeight: 700, color: words >= task.minWords ? '#0f766e' : '#b45309' }}>{words >= task.minWords ? '✓ minimum reached' : `${task.minWords - words} more to reach the minimum`}</span>
      </div>
    </div>
  );
}

export function WritingFeedback({reviews}) {
  return <div>{Object.entries(reviews).map(([key,r])=><div className="card" key={key}>
    <h3>{key==='task1'?'Task 1: chart report':'Task 2: essay'}</h3>
    <p>{r.words} words · {r.paragraphs} paragraphs · Target: {r.minimum}+ words</p>
    <p className="muted">Self-review checklist, not a grade:</p>
    <ul>{r.checklist.map(([label,question])=><li key={label}><b>{label}:</b> {question}</li>)}</ul>
    <details><summary>Read the original example response</summary><p style={{whiteSpace:'pre-wrap'}}>{IELTS_WRITING[key].model}</p></details>
  </div>)}</div>;
}
export default function WritingSection({mode,onComplete,onExit}) {
  const mock=mode==='mock';
  const [step,setStep]=useState('task1');
  const [drafts,setDrafts]=useState({task1:'',task2:''});
  const [feedback,setFeedback]=useState(false);
  const task=IELTS_WRITING[step];
  const reviews=()=>Object.fromEntries((mock?Object.keys(drafts):[step]).map(key=>[key,writingReview(drafts[key],IELTS_WRITING[key],key)]));
  const finish=()=>mock?onComplete({reviews:reviews(),drafts}):setFeedback(true);
  if(feedback) return <><WritingFeedback reviews={reviews()} /><button className="btn ghost" onClick={()=>setFeedback(false)}>Edit my answer</button> <button className="btn" onClick={onExit}>Back to IELTS Preparation</button></>;
  return <>
    <div className="card"><h3>Writing</h3><p className="muted">{mock ? '60 minutes for both tasks. Aim for about 20 minutes on Task 1 and 40 on Task 2. Task 2 carries more weight in the real test.' : 'Work through either task at your own pace. These prompts also appear in the mock.'}</p>
    {mock && <Countdown seconds={3600} active onEnd={finish} warnAt={300} />}
    <div style={{display:'flex',gap:8,marginTop:10}}>{['task1','task2'].map((key,i)=><button key={key} className={`btn btn-sm ${step===key?'':'ghost'}`} aria-pressed={step===key} onClick={()=>setStep(key)}>Task {i+1}</button>)}</div></div>
    <TaskBox taskKey={step} task={task} text={drafts[step]} setText={text=>setDrafts(prev=>({...prev,[step]:text}))} showGuidance={!mock} />
    <button className="btn block" disabled={!mock && !drafts[step].trim()} onClick={finish}>{mock?'Finish Writing':'Review this answer'}</button>
  </>;
}
