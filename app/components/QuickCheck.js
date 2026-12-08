'use client';
import { useState } from 'react';

// Shows 3 questions, sends the raw answers to the server, which re-scores and saves the best score.
export default function QuickCheck({ kind, id, title, quiz, best, onSaved }) {
  const [ans, setAns] = useState(() => quiz.map(() => -1));
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const done = res !== null;
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'check', level: null, skill: kind === 'grammar' ? 'Grammar' : 'Sounds', score: 0, detail: { kind, id, title, answers: ans } }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Could not save your score. Try again.');
      setRes(d); if (onSaved) onSaved(d);
    } catch (e) { setErr(e.message || 'Could not save.'); }
    setBusy(false);
  };
  const reset = () => { setAns(quiz.map(() => -1)); setRes(null); };
  return (
    <div style={{ marginTop: 12, border: '2px solid #14b8a6', borderRadius: 16, padding: 12, background: 'var(--tint)' }}>
      <h3 style={{ margin: '0 0 6px' }}>✏️ Quick check {typeof best === 'number' && <span className="muted" style={{ fontWeight: 600, fontSize: 13 }}>· best {best}%</span>}</h3>
      {quiz.map((q, qi) => (
        <div key={qi} style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{qi + 1}. {q.q}</div>
          {q.options.map((o, oi) => {
            const picked = ans[qi] === oi;
            const right = done && oi === q.answer; const wrong = done && picked && oi !== q.answer;
            return (
              <button key={oi} disabled={done} onClick={() => setAns(ans.map((a, i) => (i === qi ? oi : a)))} className={'quiz-opt' + (right ? ' right' : '') + (wrong ? ' wrong' : '') + (picked && !done ? ' sel' : '')} style={{ display: 'block', width: '100%', textAlign: 'left', margin: '4px 0', padding: '8px 10px', borderRadius: 10, border: '2px solid ' + (picked && !done ? 'var(--accent)' : 'var(--tealline)'), background: right ? 'var(--okbg)' : wrong ? 'var(--badbg)' : 'var(--card)', fontSize: 14 }}>{o}</button>
            );
          })}
        </div>
      ))}
      {err && <div className="error">{err}</div>}
      {!done && <button className="btn block" disabled={busy || ans.some((a) => a < 0)} onClick={submit}>{busy ? 'Saving…' : 'Check my answers'}</button>}
      {done && (
        <div>
          <div className="notice" style={{ marginTop: 6 }}><b>Score: {res.score}%</b> · +{res.xp} XP{res.xp === 0 ? ' (you only earn XP when you beat your best)' : ''}. Saved to Progress.</div>
          <button className="btn ghost btn-sm" style={{ marginTop: 6 }} onClick={reset}>Try again</button>
        </div>
      )}
    </div>
  );
}
