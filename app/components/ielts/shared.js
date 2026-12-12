'use client';
// Shared UI bits for the IELTS tab.
import { useEffect, useRef, useState } from 'react';

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Use wall-clock time across background throttling and call the latest callback.
export function Countdown({ seconds, active, onEnd, warnAt = 60 }) {
  const [left, setLeft] = useState(seconds);
  const callback = useRef(onEnd);
  useEffect(() => { callback.current = onEnd; }, [onEnd]);
  useEffect(() => {
    if (!active) return;
    const end = Date.now() + seconds * 1000;
    setLeft(seconds);
    const timer = setInterval(() => {
      const remain = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(remain);
      if (!remain) { clearInterval(timer); callback.current?.(); }
    }, 200);
    return () => clearInterval(timer);
  }, [active, seconds]);
  return <span className="pill" role="timer" style={{fontWeight:800, background:left <= warnAt ? 'var(--warnbg)' : undefined}}>⏱ {fmtTime(left)}</span>;
}

// A single objective question renderer. value/onChange kept by the parent.
export function QuestionCard({ n, q, value, onChange, locked, verdict }) {
  return (
    <div className="card" style={{ marginBottom: 10, padding: 14, borderColor: verdict ? (verdict.ok ? '#14b8a6' : '#f43f5e') : undefined }}>
      <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 6 }}>{n}. {q.prompt.replace('____', '＿＿＿')}</div>
      {q.kind === 'mcq' && (q.options || []).map((o, i) => (
        <button key={i} aria-pressed={value === i} disabled={locked} className="quiz-opt"
          style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6, border: value === i ? '2px solid var(--accent, #0f766e)' : '2px solid var(--tealline, #99f6e4)', background: value === i ? 'var(--tint2, #f0fdfa)' : 'var(--card)', borderRadius: 12, padding: '8px 12px', fontWeight: 600 }}
          onClick={() => onChange(i)}>{String.fromCharCode(65 + i)}. {o}</button>
      ))}
      {q.kind === 'tfng' && ['TRUE', 'FALSE', 'NOT GIVEN'].map((o) => (
        <button key={o} aria-pressed={value === o} disabled={locked} className="quiz-opt"
          style={{ display: 'inline-block', marginRight: 8, marginBottom: 6, border: value === o ? '2px solid var(--accent, #0f766e)' : '2px solid var(--tealline, #99f6e4)', background: value === o ? 'var(--tint2, #f0fdfa)' : 'var(--card)', borderRadius: 12, padding: '8px 14px', fontWeight: 700 }}
          onClick={() => onChange(o)}>{o}</button>
      ))}
      {q.kind === 'gap' && (
        <input className="input" disabled={locked} value={value || ''} onChange={(e) => onChange(e.target.value)}
          aria-label={`Question ${n}: ${q.prompt}`} maxLength={80} placeholder="Type your answer" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      )}
      {verdict && (
        <div className="notice" style={{ margin: '6px 0 0', fontSize: 13 }}>
          {verdict.ok ? '✅ Correct' : <>❌ Correct answer: <b>{q.kind === 'mcq' ? q.options[q.answer] : q.kind === 'tfng' ? q.answer : q.accept[0]}</b></>}
          {q.explain ? <div className="muted" style={{ marginTop: 2 }}>{q.explain}</div> : null}
        </div>
      )}
    </div>
  );
}
