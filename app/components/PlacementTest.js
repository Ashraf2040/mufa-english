'use client';
import { useState } from 'react';
import { PLEVELS, SKILL_NAME, MAX_Q, START_PTRS, byId, nextQuestion, nextPtrs } from '../data/placement';
import { speak, unlockSpeech } from '../lib/speech';

const LNAME = { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate', B2: 'Upper-intermediate', C1: 'Advanced' };
// Level placement test: adaptive, 4 skills (grammar, vocabulary, reading, listening). Re-scored on the server.
export default function PlacementTest({ progress, refresh, onLevel }) {
  const saved = progress?.placement || null;
  const [phase, setPhase] = useState('card'); // card | test | result
  const [asked, setAsked] = useState([]); // [{id,a}]
  const [hist, setHist] = useState([]); // [{lvIdx, ok}]
  const [ptrs, setPtrs] = useState(START_PTRS);
  const [cur, setCur] = useState(null);
  const [pick, setPick] = useState(-1);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const start = () => { setAsked([]); setHist([]); setPtrs(START_PTRS); setPick(-1); setErr(''); setCur(nextQuestion([], START_PTRS)); setPhase('test'); };
  const finish = async (answers) => {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'placement', level: null, skill: 'Placement', score: 0, detail: { answers } }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || 'Could not save.');
      setRes(d); setPhase('result'); if (refresh) refresh(); if (onLevel) onLevel(d.progress?.placement?.level);
    } catch (e) { setErr(e.message || 'Could not save. Try again.'); }
    setBusy(false);
  };
  const next = async () => {
    if (pick < 0) return;
    const it = byId(cur.id);
    const answers = [...asked, { id: cur.id, a: pick }];
    const h = [...hist, { sk: it.sk, lvIdx: PLEVELS.indexOf(it.lv), ok: pick === it.a }];
    setAsked(answers); setHist(h); setPick(-1);
    if (answers.length >= MAX_Q) return finish(answers);
    const np = nextPtrs(ptrs, h, it.sk); setPtrs(np);
    const nq = nextQuestion(answers, np);
    if (!nq) return finish(answers);
    setCur(nq);
  };
  if (phase === 'card') return (
    <div className="card" style={{ border: '2px solid #14b8a6', background: 'linear-gradient(150deg,#fff,#f0fdfa)' }}>
      <h3 style={{ margin: '0 0 4px' }}>🎯 Find your level</h3>
      {saved ? (<p style={{ margin: '4px 0' }}>Your level: <b>{saved.level} · {LNAME[saved.level]}</b> <span className="muted">· {new Date(saved.at).toLocaleDateString()}</span></p>) : (<p className="muted" style={{ margin: '4px 0' }}>A short test (about 10 minutes) of grammar, vocabulary, reading and listening. It gets harder when you do well and easier when you struggle, then it sets your level from A1 to C1.</p>)}
      <button className="btn btn-sm" onClick={start} style={{ marginTop: 6 }}>{saved ? 'Retake the test' : 'Start the test'}</button>
    </div>
  );
  if (phase === 'result') {
    const pl = res?.progress?.placement || saved;
    return (
      <div className="card" style={{ border: '2px solid #14b8a6' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#0f766e', color: '#fff', fontSize: 44, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>{pl?.level}</div>
          <h3 style={{ margin: 0 }}>Your level: {LNAME[pl?.level]}</h3>
          <p className="muted" style={{ margin: '4px 0' }}>{pl?.correct} of {pl?.n} right · saved to Progress and your reports</p>
        </div>
        {Object.entries(pl?.skills || {}).map(([k, v]) => (<div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}><span style={{ width: 90, fontWeight: 700, fontSize: 13 }}>{k}</span><div style={{ flex: 1, height: 12, background: '#e2e8f0', borderRadius: 6 }}><div style={{ width: v + '%', height: 12, background: '#14b8a6', borderRadius: 6 }} /></div><span style={{ width: 62, fontSize: 12 }}>{v}% · {pl?.skillLevels?.[k] || ''}</span></div>))}
        {pl?.capped && <p className="muted" style={{ fontSize: 13, margin: '4px 0' }}>Your four skills are far apart. Your level is their average, so practise your weakest skill to move up.</p>}
        <p className="muted" style={{ fontSize: 13 }}>Learn and Grammar now open at {pl?.level}. You can still pick any level. Speaking is practised in Coach, Live and Interview, not in this test.</p>
        <button className="btn btn-sm" onClick={() => setPhase('card')}>Done</button>
      </div>
    );
  }
  const n = asked.length + 1;
  return (
    <div className="card" style={{ border: '2px solid #14b8a6' }}>
      <div style={{ height: 10, background: '#e2e8f0', borderRadius: 6 }}><div style={{ height: 10, borderRadius: 6, background: '#0f766e', width: Math.round((asked.length / MAX_Q) * 100) + '%' }} /></div>
      <p className="muted" style={{ margin: '6px 0' }}>Question {n} of up to {MAX_Q} · {SKILL_NAME[cur.sk]}</p>
      {cur.sk === 'R' && <div className="notice" style={{ margin: '4px 0 8px' }}>{cur.text}</div>}
      {cur.sk === 'L' && <button className="btn btn-sm" onClick={() => { unlockSpeech(); speak(cur.text); }} style={{ marginBottom: 8 }}>🔊 Listen (tap again to repeat)</button>}
      <div style={{ fontWeight: 800, fontSize: 16, margin: '6px 0' }}>{cur.q}</div>
      {cur.o.map((o, i) => (<button key={i} className="quiz-opt" onClick={() => setPick(i)} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6, border: pick === i ? '2px solid #0f766e' : '2px solid #99f6e4', background: pick === i ? '#ccfbf1' : '#fff', borderRadius: 12, padding: '8px 12px', fontWeight: 600 }}>{o}</button>))}
      {err && <p style={{ color: '#b91c1c' }}>{err}</p>}
      <button className="btn" disabled={pick < 0 || busy} onClick={next} style={{ marginTop: 8, width: '100%' }}>{busy ? 'Saving…' : 'Next'}</button>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>No going back. Take your best guess if unsure.</p>
    </div>
  );
}
