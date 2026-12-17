'use client';
// Step 2 after the interview: a short subject quiz, then the FINAL
// evaluation (interview 60% + quiz 40%), each score shown on its own.
import { useMemo, useState } from 'react';
import { SUBJECT_QUIZ, quizSubjectFor } from '../data/subjectQuiz';
import { api } from '../lib/api';
import { humanError } from '../lib/human-error';

function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export default function InterviewQuiz({ result, onDone, onSkip }) {
  const subj = quizSubjectFor(result.type, result.subject);
  const qs = useMemo(() => SUBJECT_QUIZ[subj].map((x) => { const idx = shuffled(x.options.map((_, i) => i)); return { q: x.q, options: idx.map((i) => x.options[i]), indices: idx, answer: idx.indexOf(x.answer) }; }), [subj]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const q = qs[i];
  async function nextQ() {
    if (picked === null || saving) return;
    const nextAnswers = [...answers, q.indices[picked]];
    if (i + 1 < qs.length) { setAnswers(nextAnswers); setI(i + 1); setPicked(null); return; }
    setSaving(true);
    setError('');
    try {
      const data = await api('/api/interviews', { method: 'PATCH', body: JSON.stringify({ id: result.id, answers: nextAnswers }) });
      onDone(data.interview);
    } catch (e) {
      setError(`Your quiz result wasn't saved. ${humanError(e.message)} Try saving again.`);
      setSaving(false);
    }
  }
  return (
    <div className="card">
      <p><span className="pill">Step 2 of 2</span><span className="pill">{subj} quiz</span></p>
      <h2 style={{ fontSize: 19 }}>Interview finished. Now a quick {subj} quiz</h2>
      <p className="small muted">{qs.length} questions. Your final score = 60% interview + 40% quiz.</p>
      <div className="bar" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={qs.length}><i style={{ width: `${((i + 1) / qs.length) * 100}%` }} /></div>
      <p className="small" style={{ marginTop: 6 }}>Question {i + 1} of {qs.length}</p>
      <h3 style={{ fontSize: 17 }}>{q.q}</h3>
      {q.options.map((o, k) => {
        const shown = picked !== null;
        const border = shown ? (k === q.answer ? '#16a34a' : k === picked ? '#dc2626' : '#e2e8f0') : '#e2e8f0';
        return <button key={k} disabled={shown} onClick={() => setPicked(k)} className="btn ghost block" style={{ opacity: 1, textAlign: 'left', margin: '6px 0', border: `2px solid ${border}`, background: shown && k === q.answer ? '#dcfce7' : undefined }}>{String.fromCharCode(65 + k)}. {o}</button>;
      })}
      {picked !== null && <p className="small" style={{ fontWeight: 700, color: picked === q.answer ? '#15803d' : '#b91c1c' }}>{picked === q.answer ? 'Correct!' : `Not quite. The answer is ${String.fromCharCode(65 + q.answer)}.`}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button className="btn" disabled={picked === null || saving} onClick={nextQ}>{i + 1 < qs.length ? 'Next →' : (saving ? 'Saving…' : 'See my final result')}</button>
        <button className="btn ghost" disabled={saving} onClick={onSkip}>Skip quiz</button>
      </div>
    </div>
  );
}
