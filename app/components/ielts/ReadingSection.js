'use client';
// IELTS Reading section — 3 passages / 40 questions. Mock mode: one 60-minute
// countdown across the whole section, auto-submit at zero. Practice mode:
// one passage, untimed, with explanations after checking.
import { useState } from 'react';
import { IELTS_READING } from '../../data/ieltsReading';
import { gradeReading, answersToList } from '../../lib/ieltsScore';
import { Countdown, QuestionCard } from './shared';

export default function ReadingSection({ mode, passageIndex, onComplete, onExit }) {
  const passages = mode === 'practice' ? [IELTS_READING[passageIndex]] : IELTS_READING;
  const [pi, setPi] = useState(0);
  const passage = passages[pi];
  const [answers, setAnswers] = useState({});
  const [review, setReview] = useState(null);
  const qOffset = passages.slice(0, pi).reduce((n, p) => n + p.questions.length, 0);

  const allAnswered = passages.every((p) => p.questions.every((q) => answers[q.id] !== undefined && answers[q.id] !== ''));

  function switchPassage(i) { setPi(i); window.scrollTo(0, 0); }
  function finish() { onComplete(answersToList(answers)); }
  function checkPractice() { setReview(gradeReading(answersToList(answers))); }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h3 style={{ margin: 0 }}>📖 Reading — Passage {passage.part} of {IELTS_READING.length}: {passage.title}</h3>
        {mode === 'mock' ? <Countdown seconds={3600} active onEnd={finish} warnAt={300} /> : null}
      </div>
      {mode === 'mock' && pi === 0 && (
        <div className="notice" style={{ fontSize: 13 }}>
          Exam rules: 60 minutes for all three passages, 40 questions. For gaps, use one word or a number from the passage. There is no extra transfer time in the computer test — answer directly here.
        </div>
      )}
      <div className="card" tabIndex={0} aria-label="Reading passage" style={{ background: 'var(--tint, #f8fafc)', maxHeight: 300, overflowY: 'auto', fontSize: 14.5, lineHeight: 1.65 }}>
        {passage.paragraphs.map((p) => (
          <p key={p.tag} style={{ margin: '0 0 10px' }}><b>{p.tag}.</b> {p.text}</p>
        ))}
      </div>
      {passage.questions.map((q, i) => (
        <QuestionCard key={q.id} n={qOffset + i + 1} q={q} value={answers[q.id]}
          locked={!!review} verdict={review ? review.results.find((r) => r.id === q.id) : null}
          onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
      ))}
      {mode === 'practice' && !review && (
        <button className="btn block" disabled={!passage.questions.every((q) => answers[q.id] !== undefined && answers[q.id] !== '')} onClick={checkPractice}>Check answers</button>
      )}
      {mode === 'practice' && review && (
        <div className="card" style={{ borderColor: '#0f766e' }}>
          <h3>Passage {passage.part} result: {review.results.filter((r) => r.ok && passage.questions.some((q) => q.id === r.id)).length} of {passage.questions.length}</h3>
          <p className="muted" style={{ fontSize: 13 }}>Practice feedback — review the explanation beside each answer. This passage also appears in the mock.</p>
          <button className="btn block" style={{ marginTop: 6 }} onClick={onExit}>Back to IELTS Preparation</button>
        </div>
      )}
      {mode === 'mock' && (
        <div style={{ display: 'flex', gap: 8 }}>
          {pi > 0 && <button className="btn ghost" style={{ flex: 1 }} onClick={() => switchPassage(pi - 1)}>← Passage {passages[pi - 1].part}</button>}
          {pi + 1 < passages.length
            ? <button className="btn" style={{ flex: 1 }} onClick={() => switchPassage(pi + 1)}>Passage {passages[pi + 1].part} →</button>
            : <button className="btn" style={{ flex: 1 }} onClick={finish}>{allAnswered ? 'Finish Reading →' : 'Finish (unanswered = wrong) →'}</button>}
        </div>
      )}
    </div>
  );
}
