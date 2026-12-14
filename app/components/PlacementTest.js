'use client';
import { useState } from 'react';
import { PLEVELS, SKILL_NAME, START_PTRS, ORDER4, ORDER5, maxQ, byId, nextQuestion, nextPtrs, isRight } from '../data/placement';
import { speak, unlockSpeech, getRecognizer, srSupported, stopSpeak } from '../lib/speech';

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
  const [order, setOrder] = useState(ORDER4);
  const [heardNow, setHeardNow] = useState(null); // {alts, text}
  const [listening, setListening] = useState(false);
  const [smsg, setSmsg] = useState('');
  const start = () => { const o = srSupported() ? ORDER5 : ORDER4; setOrder(o); setAsked([]); setHist([]); setPtrs(START_PTRS); setPick(-1); setErr(''); setHeardNow(null); setSmsg(''); setCur(nextQuestion([], START_PTRS, o)); setPhase('test'); };
  const finish = async (answers) => {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'placement', level: null, skill: 'Placement', score: 0, detail: { answers } }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || 'Could not save.');
      setRes(d); setPhase('result'); if (refresh) refresh(); if (onLevel) onLevel(d.progress?.placement?.level);
    } catch (e) { setErr(e.message || 'Could not save. Try again.'); }
    setBusy(false);
  };
  const advance = async (answers, h, it) => {
    setAsked(answers); setHist(h); setPick(-1); setHeardNow(null); setSmsg('');
    if (answers.length >= maxQ(order)) return finish(answers);
    const np = nextPtrs(ptrs, h, it.sk); setPtrs(np);
    const nq = nextQuestion(answers, np, order);
    if (!nq) return finish(answers);
    setCur(nq);
  };
  const next = async () => {
    const it = byId(cur.id);
    if (it.sk === 'S') {
      if (!heardNow) return;
      const a = { id: cur.id, heard: heardNow.alts };
      return advance([...asked, a], [...hist, { sk: 'S', lvIdx: PLEVELS.indexOf(it.lv), ok: isRight(it, a) }], it);
    }
    if (pick < 0) return;
    const a = { id: cur.id, a: pick };
    return advance([...asked, a], [...hist, { sk: it.sk, lvIdx: PLEVELS.indexOf(it.lv), ok: isRight(it, a) }], it);
  };
  const listen = () => {
    setSmsg(''); stopSpeak(); const r = getRecognizer();
    if (!r) { setSmsg('This browser cannot listen.'); return; }
    r.maxAlternatives = 5; let got = false; setListening(true);
    r.onresult = (e) => { got = true; const alts = Array.from(e.results[0] || []).map((x) => x.transcript); setHeardNow({ alts, text: alts[0] || '' }); };
    r.onerror = (e) => { setListening(false); setSmsg(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it in your browser settings, or skip speaking.' : e.error === 'no-speech' ? 'I did not hear anything. Try again, or skip speaking.' : 'Listening failed. Try again, or skip speaking.'); };
    r.onend = () => { setListening(false); if (!got) setSmsg((m) => m || 'I did not hear a word. Try again, or skip speaking.'); };
    try { r.start(); } catch (e) { setListening(false); setSmsg('Could not start the microphone. You can skip speaking.'); }
  };
  // Skip speaking: drop every speaking answer, continue with the four other skills (no zero is counted).
  const skipSpeaking = () => {
    const o = ORDER4; setOrder(o); const kept = asked.filter((x) => byId(x.id)?.sk !== 'S'); const hk = hist.filter((x) => x.sk !== 'S');
    setAsked(kept); setHist(hk); setHeardNow(null); setSmsg('');
    const nq = nextQuestion(kept, ptrs, o); if (!nq || kept.length >= maxQ(o)) return finish(kept); setCur(nq);
  };
  if (phase === 'card') return (
    <div className="card" style={{ border: '2px solid var(--teal)', background: 'linear-gradient(150deg, var(--card), var(--tint))' }}>
      <h3 style={{ margin: '0 0 4px' }}>🎯 Find your level</h3>
      {saved ? (<p style={{ margin: '4px 0' }}>Estimated starting level: <b>{saved.level} · {LNAME[saved.level]}</b> <span className="muted">· {new Date(saved.at).toLocaleDateString()}</span></p>) : (<p className="muted" style={{ margin: '4px 0' }}>A short test (about 12 minutes) of grammar, vocabulary, reading, listening and speaking (speaking needs a microphone and a browser that can listen). It gets harder when you do well and easier when you struggle, then it suggests where to start from A1 to C1. It does not assess writing or certify proficiency.</p>)}
      <button className="btn btn-sm" onClick={start} style={{ marginTop: 6 }}>{saved ? 'Retake the test' : 'Start the test'}</button>
    </div>
  );
  if (phase === 'result') {
    const pl = res?.progress?.placement || saved;
    return (
      <div className="card" style={{ border: '2px solid #14b8a6' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 110, height: 110, borderRadius: '50%', background: '#0f766e', color: '#fff', fontSize: 44, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>{pl?.level}</div>
          <h3 style={{ margin: 0 }}>Estimated starting level: {LNAME[pl?.level]}</h3>
          <p className="muted" style={{ margin: '4px 0' }}>{pl?.correct} of {pl?.n} right · saved to Progress and your reports</p>
        </div>
        {Object.entries(pl?.skills || {}).map(([k, v]) => (<div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}><span style={{ width: 90, fontWeight: 700, fontSize: 13 }}>{k}</span><div style={{ flex: 1, height: 12, background: 'var(--track)', borderRadius: 6 }}><div style={{ width: v + '%', height: 12, background: '#14b8a6', borderRadius: 6 }} /></div><span style={{ width: 62, fontSize: 12 }}>{v}% · {pl?.skillLevels?.[k] || ''}</span></div>))}
        {pl && pl.speakingTested === false && <p className="notice" style={{ margin: '4px 0', fontSize: 13 }}>Speaking was not tested (no microphone or speech recognition), so this level is the average of the other four skills. Retake on Chrome with the microphone allowed to include speaking.</p>}
        {pl?.speakingTested && <p className="muted" style={{ fontSize: 12.5, margin: '4px 0' }}>The speaking item checks recognized words only. Pronunciation and spoken fluency were not assessed.</p>}
        {pl?.capped && <p className="muted" style={{ fontSize: 13, margin: '4px 0' }}>Your skills are far apart. Your level is their average, so practise your weakest skill to move up.</p>}
        <p className="muted" style={{ fontSize: 13 }}>Learn and Grammar now open at {pl?.level}. You can still pick any level. </p>
        <button className="btn btn-sm" onClick={() => setPhase('card')}>Done</button>
      </div>
    );
  }
  const n = asked.length + 1; const isS = cur.sk === 'S';
  return (
    <div className="card" style={{ border: '2px solid #14b8a6' }}>
      <div style={{ height: 10, background: 'var(--track)', borderRadius: 6 }}><div style={{ height: 10, borderRadius: 6, background: '#0f766e', width: Math.round((asked.length / maxQ(order)) * 100) + '%' }} /></div>
      <p className="muted" style={{ margin: '6px 0' }}>Question {n} of {maxQ(order)} · {SKILL_NAME[cur.sk]}</p>
      {cur.sk === 'R' && <div className="notice" style={{ margin: '4px 0 8px' }}>{cur.text}</div>}
      {cur.sk === 'L' && <button className="btn btn-sm" onClick={() => { unlockSpeech(); speak(cur.text); }} style={{ marginBottom: 8 }}>🔊 Listen (tap again to repeat)</button>}
      <div style={{ fontWeight: 800, fontSize: 16, margin: '6px 0' }}>{cur.q}</div>
      {isS ? (
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, margin: '6px 0', padding: '10px 12px', background: 'var(--warnbg)', border: '2px solid var(--warnink)', borderRadius: 12 }}>{cur.text}</div>
          <div style={{ display: 'flex', gap: 8, margin: '6px 0' }}>
            <button className="btn btn-sm ghost" onClick={() => { unlockSpeech(); speak(cur.text); }}>🔊 Hear it</button>
            <button className="btn btn-sm" disabled={listening} onClick={listen}>{listening ? '… listening' : '🎤 Say it'}</button>
          </div>
          {heardNow && <p style={{ margin: '4px 0' }}>Heard: <b>{heardNow.text || '(nothing clear)'}</b> <span className="muted">· tap Next, or the mic to try again</span></p>}
          {smsg && <p style={{ color: 'var(--badink)', margin: '4px 0' }}>{smsg}</p>}
          <p className="muted" style={{ fontSize: 12, margin: '4px 0' }}>Speaking is scored from what your browser's speech recognition heard, so it is approximate.</p>
          <button className="btn btn-sm ghost" onClick={skipSpeaking}>Skip speaking (no microphone)</button>
        </div>
      ) : cur.o.map((o, i) => (<button key={i} className="quiz-opt" onClick={() => setPick(i)} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6, border: pick === i ? '2px solid var(--accent)' : '2px solid var(--tealline)', background: pick === i ? 'var(--tint2)' : 'var(--card)', borderRadius: 12, padding: '8px 12px', fontWeight: 600 }}>{o}</button>))}
      {err && <p style={{ color: 'var(--badink)' }}>{err}</p>}
      <button className="btn" disabled={(isS ? !heardNow : pick < 0) || busy} onClick={next} style={{ marginTop: 8, width: '100%' }}>{busy ? 'Saving…' : 'Next'}</button>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>No going back. Take your best guess if unsure.</p>
    </div>
  );
}
