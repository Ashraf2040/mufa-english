'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PLEVELS, SKILL_NAME, START_PTRS, ORDER4, ORDER5, maxQ, byId, nextQuestion, nextPtrs, isRight } from '../data/placement';
import { speak, unlockSpeech, getRecognizer, srSupported, stopSpeak } from '../lib/speech';

const LNAME = { A1: 'Beginner', A2: 'Elementary', B1: 'Intermediate', B2: 'Upper-intermediate', C1: 'Advanced' };
const PRACTICE = {
  Grammar: 'In Grammar, choose a rule at your suggested level and write three examples of your own.',
  Vocabulary: 'In Learn, pick five words from a lesson. Recall them without looking, then use each in a sentence.',
  Reading: 'Read a short lesson text. State its main point and find one line that supports your answer.',
  Listening: 'In Learn, play a dialogue without reading first. Note the main idea and two details, then check against the transcript.',
  Speaking: 'In Sounds, use Say it for word practice. Then record a short answer in your own words to practise speaking beyond repetition.',
};

function PlacementReportContent({ result }) {
  const rows = ORDER5.map((key) => {
    const skill = SKILL_NAME[key];
    const level = result.skillLevels?.[skill];
    const score = result.skills?.[skill];
    return { key, skill, level, index: PLEVELS.indexOf(level), score: Number.isFinite(score) && score >= 0 && score <= 100 ? score : null };
  });
  const listeningExcluded = result.listeningTested === false;
  const assessed = rows.filter(({ key }) => (key !== 'S' || result.speakingTested === true) && (key !== 'L' || !listeningExcluded));
  const excluded = result.speakingTested === false;
  const complete = (excluded || result.speakingTested === true) && assessed.every(({ index, score }) => index >= 0 && score !== null);
  // Show the historical result as saved. Only explain its exact calculation when the saved inputs agree.
  const sum = assessed.reduce((total, row) => total + row.index, 0);
  const canExplain = complete && PLEVELS[Math.floor(sum / assessed.length + 0.001)] === result.level;
  const practice = complete ? [...assessed].sort((a, b) => a.index - b.index || a.score - b.score).slice(0, 2) : [];
  const date = result.at ? new Date(result.at) : null;
  return (
    <>
      <header className="placement-heading">
        <p className="placement-kicker">MUFA ENGLISH · PLACEMENT TEST</p>
        <h2>Placement test report</h2>
        <p className="placement-level"><b>{result.level}</b> <span>{LNAME[result.level]}</span></p>
        <p>Estimated starting level{date && Number.isFinite(date.getTime()) ? ` · ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</p>
        {Number.isFinite(result.correct) && Number.isFinite(result.n) && result.n > 0 && <p>{result.correct} of {result.n} items correct. This is not how the overall level is calculated.</p>}
      </header>
      <section>
        <h3>Results by skill</h3>
        <table className="placement-results">
          <thead><tr><th scope="col">Skill</th><th scope="col">Items correct</th><th scope="col">Estimated level</th></tr></thead>
          <tbody>{rows.map(({ key, skill, level, index, score }) => (
            <tr key={key}><th scope="row">{key === 'S' ? 'Speaking (repeat aloud)' : skill}</th>
              {((key === 'S' && excluded) || (key === 'L' && listeningExcluded)) ? <td colSpan={2}>Not assessed</td> : <><td>{score === null ? 'Not saved' : `${score}%`}</td><td>{index < 0 ? 'Not saved' : level}</td></>}
            </tr>
          ))}</tbody>
        </table>
      </section>
      <section>
        <h3>How the level was calculated</h3>
        <p>Question difficulty adjusts separately for each skill. A skill's estimated level is the highest level at which at least half of its items were correct, or A1 if none met that mark. Percentages describe the items you got, which can vary in difficulty.</p>
        <p>Each assessed skill level counts equally. MUFA averages the level numbers (A1 = 0, A2 = 1, B1 = 2, B2 = 3, C1 = 4) and rounds down to the lower whole level.</p>
        {canExplain ? <p className="placement-calculation"><b>For this attempt:</b> ({assessed.map(({ index }) => index).join(' + ')}) ÷ {assessed.length} = {Number((sum / assessed.length).toFixed(2))} → <b>{result.level}</b></p> : <p>The exact breakdown is not available for this saved attempt.</p>}
        {excluded && <p>Speaking was not assessed and did not count toward your level.</p>}
        {listeningExcluded && <p>Listening was not assessed and did not count toward your level. Use a device that can play the questions if you want to include listening in a retake.</p>}
      </section>
      <section>
        <h3>What to practise next</h3>
        {practice.length ? <><p>Start with the lowest estimated skill levels. If levels tie, use the item scores as a guide.</p><ol>{practice.map(({ skill }) => <li key={skill}><b>{skill}:</b> {PRACTICE[skill]}</li>)}</ol></> : <p>There is not enough saved skill detail to rank what to practise. Start with a lesson at {result.level} and note where you need more practice.</p>}
        {excluded && <p>To get a repeat-aloud result, retake only if you want to include that check, using a browser with speech recognition and microphone access.</p>}
        <p className="placement-note">This is a study recommendation, not a certificate. The test does not assess writing, pronunciation quality, or spoken fluency. When included, speaking measures how closely the words your browser recognizes match the prompt.</p>
      </section>
    </>
  );
}

const REPORT_STYLES = `
  .placement-report { color: var(--ink); line-height: 1.45; overflow-wrap: anywhere }
  .placement-report section { margin: 17px 0 0 }
  .placement-report p { margin: 5px 0 }
  .placement-report h3 { margin: 0 0 5px }
  .placement-heading { padding: 14px; background: var(--tint); border: 1px solid var(--tealline); border-radius: 12px }
  .placement-heading h2 { margin: 2px 0 6px }
  .placement-kicker { font-weight: 800; letter-spacing: .08em; font-size: .72rem }
  .placement-level { display: flex; gap: 10px; align-items: center; font-weight: 700 }
  .placement-level b { background: #0f766e; color: white; border-radius: 8px; padding: 3px 10px; font-size: 1.3em }
  .placement-results { width: 100%; border-collapse: collapse; font-size: .88em }
  .placement-results :is(th, td) { text-align: left; border-bottom: 1px solid var(--line); padding: 6px 4px; vertical-align: top }
  .placement-results thead { background: var(--tint) }
  .placement-calculation { background: var(--tint); padding: 7px 9px; border-radius: 6px }
  .placement-report ol { margin: 4px 0; padding-inline-start: 22px }
  .placement-report li + li { margin-top: 3px }
  .placement-note { font-size: .86em; color: var(--muted) }
  .placement-print { display: none }
  @media print {
    @page { margin: 14mm }
    body:has(> .placement-print) { background: white !important; color: #132821; margin: 0; padding: 0; }
    body:has(> .placement-print) > :not(.placement-print) { display: none !important }
    body > .placement-print {
      display: block !important; --ink: #132821; --muted: #364840; --tint: #ebf5f1;
      --tealline: #aac9bb; --line: #ccd9d2; font: 10.5pt/1.35 Arial, sans-serif;
      print-color-adjust: exact; -webkit-print-color-adjust: exact;
    }
    .placement-print section { break-inside: avoid; margin-top: 12px }
    .placement-print .placement-heading { break-inside: avoid }
  }
`;

// Only question IDs are stored, so an immediate retake in this browser can avoid repeats.
const ROTATION_KEY = 'mufa-placement-last-set-v1';
function recentPlacementIds() {
  try {
    const ids = JSON.parse(window.localStorage.getItem(ROTATION_KEY) || '[]');
    return Array.isArray(ids) ? ids.slice(0, 25).filter((id) => typeof id === 'string') : [];
  } catch { return []; }
}

// Level placement test: adaptive, 4 or 5 skills. Re-scored on the server.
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
  const [audioState, setAudioState] = useState('idle');
  const audioAttempt = useRef(0);
  const audioDeadline = useRef(null);
  useEffect(() => () => { ++audioAttempt.current; clearTimeout(audioDeadline.current); }, []);
  const resetQuestionAudio = () => {
    ++audioAttempt.current;
    clearTimeout(audioDeadline.current);
    setAudioState('idle');
  };
  const playQuestion = (item) => {
    const attempt = ++audioAttempt.current;
    setAudioState((v) => v === 'ready' ? v : 'playing');
    clearTimeout(audioDeadline.current);
    const done = (ok) => {
      if (attempt !== audioAttempt.current) return;
      ++audioAttempt.current;
      clearTimeout(audioDeadline.current);
      setAudioState((v) => ok || v === 'ready' ? 'ready' : 'unavailable');
    };
    audioDeadline.current = setTimeout(() => done(false), 45000);
    unlockSpeech();
    try {
      speak(item.text, done, { caption: 'Playing the listening clip. The transcript stays hidden during the test.', quietFailure: true });
    } catch { done(false); }
  };
  const priorSet = useRef([]);
  const shownSet = useRef([]);
  const showQuestion = (item) => {
    resetQuestionAudio();
    shownSet.current.push(item.id);
    try { window.localStorage.setItem(ROTATION_KEY, JSON.stringify(shownSet.current)); } catch { /* rotation still works in this component */ }
    setCur(item);
  };
  const start = () => {
    const o = srSupported() ? ORDER5 : ORDER4;
    const stored = recentPlacementIds();
    priorSet.current = [...new Set([...stored, ...shownSet.current])];
    shownSet.current = [];
    setOrder(o); setAsked([]); setHist([]); setPtrs(START_PTRS); setPick(-1); setErr(''); setHeardNow(null); setSmsg('');
    showQuestion(nextQuestion([], START_PTRS, o, priorSet.current)); setPhase('test');
  };
  const finish = async (answers) => {
    setPhase('saving'); setBusy(true); setErr('');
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
    const nq = nextQuestion(answers, np, order, priorSet.current);
    if (!nq) return finish(answers);
    showQuestion(nq);
  };
  const next = async () => {
    const it = byId(cur.id);
    if (it.sk === 'S') {
      if (!heardNow) return;
      const a = { id: cur.id, heard: heardNow.alts };
      return advance([...asked, a], [...hist, { sk: 'S', lvIdx: PLEVELS.indexOf(it.lv), ok: isRight(it, a) }], it);
    }
    if (pick < 0 || (it.sk === 'L' && audioState !== 'ready')) return;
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
  // Exclude the whole skipped skill, even if some earlier items were answered.
  const skipSkill = (skill) => {
    stopSpeak(); resetQuestionAudio();
    const o = order.filter((key) => key !== skill); setOrder(o);
    const kept = asked.filter((x) => byId(x.id)?.sk !== skill);
    const hk = hist.filter((x) => x.sk !== skill);
    setAsked(kept); setHist(hk); setPick(-1); setHeardNow(null); setSmsg('');
    if (kept.length >= maxQ(o)) return finish(kept);
    const nq = nextQuestion(kept, ptrs, o, priorSet.current);
    if (!nq) return finish(kept);
    showQuestion(nq);
  };
  if (phase === 'card') return (
    <div className="card" style={{ border: '2px solid var(--teal)', background: 'linear-gradient(150deg, var(--card), var(--tint))' }}>
      <h3 style={{ margin: '0 0 4px' }}>🎯 Find your level</h3>
      {saved ? (<p style={{ margin: '4px 0' }}>Estimated starting level: <b>{saved.level} · {LNAME[saved.level]}</b> <span className="muted">· {new Date(saved.at).toLocaleDateString()}</span></p>) : (<p className="muted" style={{ margin: '4px 0' }}>A short test (about 12 minutes, up to 25 questions) of grammar, vocabulary, reading, listening and speaking (speaking needs a microphone and a browser that can listen). It gets harder when you do well and easier when you struggle, then it suggests where to start from A1 to C1. It does not assess writing or certify proficiency.</p>)}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {saved && <button className="btn btn-sm" onClick={() => { setRes(null); setPhase('result'); }}>View placement report</button>}
        <button className={`btn btn-sm${saved ? ' ghost' : ''}`} onClick={start}>{saved ? 'Retake the test' : 'Start the test'}</button>
      </div>
    </div>
  );
  if (phase === 'result') {
    const pl = res?.progress?.placement || saved;
    if (!pl) return <div className="card"><p>No saved placement result.</p><button className="btn btn-sm" onClick={() => setPhase('card')}>Back</button></div>;
    return (
      <div className="card placement-report" style={{ border: '2px solid var(--teal)' }}>
        <style>{REPORT_STYLES}</style>
        <PlacementReportContent result={pl} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <button className="btn btn-sm" onClick={() => window.print()}>Print / Save as PDF</button>
          <button className="btn btn-sm ghost" onClick={() => setPhase('card')}>Done</button>
        </div>
        {createPortal(<article className="placement-report placement-print"><PlacementReportContent result={pl} /></article>, document.body)}
      </div>
    );
  }
  if (phase === 'saving') return (
    <div className="card">
      {busy ? <p role="status">Saving your placement result…</p> : (
        <>
          <p className="error" role="alert">{err}</p>
          <button className="btn btn-sm" onClick={() => finish(asked)}>Retry saving</button>
        </>
      )}
    </div>
  );
  const n = Math.min(asked.length + 1, maxQ(order)); const isS = cur.sk === 'S';
  return (
    <div className="card" style={{ border: '2px solid #14b8a6' }}>
      <div style={{ height: 10, background: 'var(--track)', borderRadius: 6 }}><div style={{ height: 10, borderRadius: 6, background: '#0f766e', width: Math.round((asked.length / maxQ(order)) * 100) + '%' }} /></div>
      <p className="muted" style={{ margin: '6px 0' }}>Question {n} of {maxQ(order)} · {SKILL_NAME[cur.sk]}</p>
      {cur.sk === 'R' && <div className="notice" style={{ margin: '4px 0 8px' }}>{cur.text}</div>}
      {cur.sk === 'L' && <div style={{ marginBottom: 8 }}>
        <button className="btn btn-sm" onClick={() => playQuestion(cur)}>🔊 {audioState === 'unavailable' ? 'Try audio again' : 'Listen (tap again to repeat)'}</button>{' '}
        <button className="btn btn-sm ghost" onClick={() => skipSkill('L')}>Continue without listening</button>
        {audioState === 'unavailable' && <p role="status" className="notice" style={{ marginTop: 8 }}>Could not play this listening question. Try the audio again, or continue without listening. None of the listening questions will count if you skip this skill.</p>}
        {audioState === 'idle' && <p className="small muted">Play the audio before answering. If you cannot hear it, continue without listening. Skipped listening will not count toward your level.</p>}
        {audioState === 'playing' && <p className="small muted" role="status">Playing the question. You can answer when the audio ends.</p>}
      </div>}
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
          <button className="btn btn-sm ghost" onClick={() => skipSkill('S')}>Skip speaking (no microphone)</button>
        </div>
      ) : cur.o.map((o, i) => (<button key={i} className="quiz-opt" onClick={() => setPick(i)} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6, border: pick === i ? '2px solid var(--accent)' : '2px solid var(--tealline)', background: pick === i ? 'var(--tint2)' : 'var(--card)', borderRadius: 12, padding: '8px 12px', fontWeight: 600 }}>{o}</button>))}
      {err && <p style={{ color: 'var(--badink)' }}>{err}</p>}
      <button className="btn" disabled={(isS ? !heardNow : pick < 0 || (cur.sk === 'L' && audioState !== 'ready')) || busy} onClick={next} style={{ marginTop: 8, width: '100%' }}>{busy ? 'Saving…' : 'Next'}</button>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>{cur.sk === 'L' && audioState !== 'ready' ? 'No going back.' : 'No going back. Take your best guess if unsure.'}</p>
    </div>
  );
    }
