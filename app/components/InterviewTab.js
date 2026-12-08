'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { INTERVIEW_SUBJECTS, interviewQuestionsFor } from '../data/content';
import { assessInterviewAnswer } from '../lib/assess';
import { firstName } from '../lib/personalize';
import { api } from '../lib/api';
import { humanError } from '../lib/human-error';
import { speak, stopSpeak, getRecognizer, srSupported } from '../lib/speech';
import { InterviewScene } from './Avatar';
const InterviewRoom3D = dynamic(() => import('./InterviewRoom3D'), { ssr: false, loading: () => <InterviewScene /> });

export default function InterviewTab({ user, progress, refresh, onReport, lite3D }) {
  const first = firstName(user);
  const [subject, setSubject] = useState('');
  const [started, setStarted] = useState(false);
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answerVia, setAnswerVia] = useState('typed');
  const [ivErr, setIvErr] = useState('');
  const [listening, setListening] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [result, setResult] = useState(null);
  const [resumeDraft, setResumeDraft] = useState(null);
  // --- Hands-free interview engine ---
  // Flow phases: 'idle' | 'carter' (Ms. Carter speaking) | 'listening'
  // | 'countdown' (speech paused, 5s silence timer running) | 'prompting'
  // (gently nudging a silent user) | 'feedback' (answer scored, auto-advance
  // countdown) | 'done'. The user taps Start once; after that Ms. Carter
  // asks, the mic listens, and ~5s of silence after an answer moves on.
  const [autoMode, setAutoModeState] = useState(() => srSupported());
  const [flow, setFlowState] = useState('idle');
  const [liveHeard, setLiveHeard] = useState('');
  const [silenceLeft, setSilenceLeft] = useState(5);
  const [noSpeechLeft, setNoSpeechLeft] = useState(20);
  const [advanceIn, setAdvanceIn] = useState(0);
  const [micError, setMicError] = useState('');
  const flowRef = useRef('idle');
  const autoModeRef = useRef(srSupported());
  const qiRef = useRef(0);
  const answersRef = useRef([]);
  const recRef = useRef(null);
  const stoppingRef = useRef(false);
  const finalRef = useRef('');
  const lastSpeechRef = useRef(0);
  const questionStartRef = useRef(0);
  const promptedRef = useRef(false);
  const watchRef = useRef(null);
  const advanceTimerRef = useRef(null);
  const advanceTickRef = useRef(null);
  const askTokenRef = useRef(0);
  function setFlow(f) { flowRef.current = f; setFlowState(f); }
  function setAutoMode(v) { autoModeRef.current = v; setAutoModeState(v); }
  // Subject-aware question list: Physics/Chemistry swap in their own
  // Subject Knowledge questions; any other subject keeps the generic set.
  const questions = interviewQuestionsFor(subject);
  const q = questions[qi];
  useEffect(() => {
    try {
      const d = window.localStorage.getItem('mufa-interview-draft');
      if (d) setResumeDraft(JSON.parse(d));
    } catch (e) {}
  }, []);
  function saveDraft(subjectVal, qiVal, answersVal) {
    try { window.localStorage.setItem('mufa-interview-draft', JSON.stringify({ subject: subjectVal, qi: qiVal, answers: answersVal })); } catch (e) {}
  }
  function clearDraft() { try { window.localStorage.removeItem('mufa-interview-draft'); } catch (e) {} }
  function resume() {
    if (!resumeDraft) return;
    // A draft saved for a removed subject (Art, PE, Music, ICT,
    // Kindergarten) resumes as Science instead of showing a dead subject.
    setSubject(INTERVIEW_SUBJECTS.includes(resumeDraft.subject) ? resumeDraft.subject : 'Science'); setAnswers(resumeDraft.answers || []); answersRef.current = resumeDraft.answers || []; setQi(resumeDraft.qi || 0); qiRef.current = resumeDraft.qi || 0; setStarted(true); setResumeDraft(null);
  }
  function record() {
    const r = getRecognizer();
    if (!r) { setAnswer('Voice recognition is not available — please type your answer.'); return; }
    setListening(true);
    r.onresult = (e) => { setAnswer(e.results[0][0].transcript); setAnswerVia('voice'); setListening(false); };
    r.onerror = () => { setListening(false); };
    r.onend = () => setListening(false);
    r.start();
  }
  // Score + save one answer. Unlike the old manual submit, this accepts an
  // empty answer: a question the user never answered is recorded with the
  // near-0 score the scorer gives empty text, instead of blocking the flow.
  function recordAnswer(text, via, qObj, qiVal) {
    const a = assessInterviewAnswer(text, qObj.q, qObj.model, via, answersRef.current.map((x) => x.answer));
    setFeedback(a);
    const nextAnswers = [...answersRef.current, { q: qObj.q, phase: qObj.phase, answer: text, model: qObj.model, via, score: a.overall }];
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    saveDraft(subject, qiVal, nextAnswers);
    return a;
  }
  function submitAnswer() {
    if (!answer.trim()) { setIvErr('Type or say your answer first.'); return; }
    setIvErr('');
    recordAnswer(answer, answerVia, q, qi);
  }
  // --- Hands-free engine (auto mode only) ---
  function stopListening() {
    stoppingRef.current = true;
    if (watchRef.current) { clearInterval(watchRef.current); watchRef.current = null; }
    try { recRef.current && recRef.current.stop(); } catch (e) {}
  }
  function clearAdvanceTimers() {
    if (advanceTimerRef.current) { clearTimeout(advanceTimerRef.current); advanceTimerRef.current = null; }
    if (advanceTickRef.current) { clearInterval(advanceTickRef.current); advanceTickRef.current = null; }
  }
  function stopAll() {
    clearAdvanceTimers();
    stopListening();
    stopSpeak();
  }
  function switchToManual(msg) {
    stopAll();
    setAutoMode(false);
    setFlow('idle');
    if (msg) setMicError(msg);
  }
  function askQuestion(idx) {
    const token = ++askTokenRef.current;
    clearAdvanceTimers();
    qiRef.current = idx;
    setQi(idx);
    setAnswer(''); setAnswerVia('typed'); setFeedback(null); setIvErr('');
    finalRef.current = ''; setLiveHeard('');
    lastSpeechRef.current = 0;
    questionStartRef.current = Date.now();
    promptedRef.current = false;
    setSilenceLeft(5); setNoSpeechLeft(20);
    const qq = questions[idx];
    if (!qq) return;
    // Ms. Carter asks out loud. The mic stays OFF while she speaks, so her
    // own voice is never mistaken for the user's answer.
    setFlow('carter');
    stopListening();
    speak(qq.q, () => {
      if (askTokenRef.current !== token) return; // superseded by a newer question
      if (!autoModeRef.current) return;
      questionStartRef.current = Date.now();
      beginListening();
    });
  }
  function beginListening() {
    if (!srSupported() || !autoModeRef.current) { setFlow('idle'); return; }
    stopListening();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    recRef.current = r;
    stoppingRef.current = false;
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalRef.current += (finalRef.current ? ' ' : '') + res[0].transcript.trim();
        else interim += res[0].transcript;
      }
      lastSpeechRef.current = Date.now();
      setAnswer(finalRef.current);
      setAnswerVia('voice');
      setLiveHeard(interim);
      if (flowRef.current === 'countdown') setFlow('listening');
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        switchToManual('Microphone access was blocked, so hands-free voice is off — answer by typing instead (manual mode). Tap “Allow” for the microphone and reload to try hands-free again.');
      }
    };
    // Chrome stops the recognizer after a few seconds of silence even in
    // continuous mode — restart it while we are still listening.
    r.onend = () => {
      if (stoppingRef.current || !autoModeRef.current) return;
      if (flowRef.current !== 'listening' && flowRef.current !== 'countdown') return;
      setTimeout(() => {
        if (stoppingRef.current || !autoModeRef.current) return;
        if (flowRef.current !== 'listening' && flowRef.current !== 'countdown') return;
        try { recRef.current && recRef.current.start(); } catch (e) {}
      }, 300);
    };
    try {
      r.start();
      setFlow('listening');
    } catch (e) {
      switchToManual('Voice recognition could not start in this browser — answer by typing instead (manual mode).');
      return;
    }
    if (watchRef.current) clearInterval(watchRef.current);
    watchRef.current = setInterval(tickWatcher, 500);
  }
  // Runs twice a second while listening: 5s of silence after speech means
  // the answer is done; 20s of no speech at all gets one gentle prompt,
  // then 10 more seconds of silence moves on with the question unanswered.
  function tickWatcher() {
    const f = flowRef.current;
    if (f !== 'listening' && f !== 'countdown') return;
    const now = Date.now();
    const heard = finalRef.current.trim();
    if (heard) {
      const silentFor = (now - lastSpeechRef.current) / 1000;
      setSilenceLeft(Math.max(0, Math.ceil(5 - silentFor)));
      if (silentFor >= 1 && f === 'listening') setFlow('countdown');
      if (silentFor >= 5) submitAuto();
      return;
    }
    const waited = (now - questionStartRef.current) / 1000;
    setNoSpeechLeft(Math.max(0, Math.ceil(20 - waited)));
    if (!promptedRef.current && waited >= 20) {
      promptedRef.current = true;
      setFlow('prompting');
      stopListening();
      speak('Take your time — would you like to answer, or shall I move on?', () => {
        if (flowRef.current !== 'prompting') return;
        questionStartRef.current = Date.now() - 20000; // 10s left before moving on
        beginListening();
      });
      return;
    }
    if (promptedRef.current && waited >= 30) submitAuto();
  }
  function submitAuto() {
    if (flowRef.current === 'feedback' || flowRef.current === 'done') return;
    stopListening();
    stopSpeak();
    const text = finalRef.current.trim();
    setAnswer(text);
    setAnswerVia('voice');
    recordAnswer(text, 'voice', questions[qiRef.current], qiRef.current);
    setFlow('feedback');
    setAdvanceIn(7);
    advanceTickRef.current = setInterval(() => setAdvanceIn((v) => Math.max(0, v - 1)), 1000);
    advanceTimerRef.current = setTimeout(() => autoAdvance(), 7000);
  }
  function autoAdvance() {
    clearAdvanceTimers();
    const nextQi = qiRef.current + 1;
    if (nextQi < questions.length) { askQuestion(nextQi); return; }
    finishInterview();
  }
  async function finishInterview() {
    setFlow('done');
    try {
      const d = await api('/api/interviews', { method: 'POST', body: JSON.stringify({ subject, answers: answersRef.current }) });
      setResult(d.interview);
      clearDraft();
      refresh();
    } catch (e) { setIvErr(humanError(e.message)); setFlow('idle'); }
  }
  function skipQuestion() {
    if (flowRef.current === 'feedback' || flowRef.current === 'done') return;
    submitAuto();
  }
  async function startInterview() {
    setIvErr(''); setMicError('');
    // The tap on Start is the user gesture: ask for the mic once, up front,
    // so the recognizer never has to pop a permission prompt mid-interview.
    if (autoModeRef.current && srSupported()) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch (e) {
        setMicError('Microphone access was denied, so hands-free voice is off — you can type your answers instead (manual mode).');
        setAutoMode(false);
      }
    }
    setStarted(true);
  }
  // Kick off the auto flow once the room opens (first start or resume).
  useEffect(() => {
    if (started && autoModeRef.current && srSupported() && !result) askQuestion(qiRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);
  // Never leave the mic or Ms. Carter's voice running after leaving the tab.
  useEffect(() => () => stopAll(), []);
  async function next() {
    if (qi + 1 < questions.length) { setQi(qi + 1); setAnswer(''); setAnswerVia('typed'); setFeedback(null); return; }
    try {
      const d = await api('/api/interviews', { method: 'POST', body: JSON.stringify({ subject, answers }) });
      setResult(d.interview);
      clearDraft();
      refresh();
    } catch (e) { setIvErr(humanError(e.message)); }
  }
  if (result) {
    return (
      <div className="card center">
        <div style={{ fontSize: 44 }}>🎓</div>
        <h2>Interview complete!</h2>
        <p className="muted">Teacher interview — {result.subject} • with Ms. Carter</p>
        <p style={{ fontSize: 34, fontWeight: 900, color: '#0f766e' }}>{result.overall} / 100</p>
        {Object.entries(result.perPhase).map(([k, v]) => (
          <div key={k} className="meter-row"><span className="lbl">{k}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
        ))}
        <div style={{ textAlign: 'left' }}>
          <h3>Skills</h3>
          {Object.entries(result.skills).filter(([, v]) => typeof v === 'number').map(([k, v]) => (
            <div key={k} className="meter-row"><span className="lbl" style={{ textTransform: 'capitalize' }}>{k}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
          ))}
          {result.skills.pronunciation === null && <p className="small">Pronunciation was not assessed — your answers were typed. Answer by voice to get a pronunciation score.</p>}
          <h3>Reham&apos;s tips</h3>
          <ul>{result.tips.map((t, i) => <li key={i} className="small">{t}</li>)}</ul>
        </div>
        <button className="btn block" onClick={() => onReport({ title: `Teacher Interview Report — ${result.subject}`, score: result.overall, rows: [['Subject', result.subject], ['Interviewer', 'Ms. Carter (HR)'], ['Overall', `${result.overall} / 100`], ...Object.entries(result.perPhase).map(([k, v]) => [`Phase: ${k}`, `${v} / 100`]), ...Object.entries(result.skills).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k[0].toUpperCase() + k.slice(1), `${v} / 100`])], strengths: result.overall >= 70 ? ['Confident, clear answers with good examples.', 'Strong structure across all four phases.'] : ['You completed all 11 interview questions.'], improvements: ['Add a concrete example to every answer.', 'Practise the Subject Knowledge questions again.'], tips: result.tips })}>📄 View / Print Report</button>
        <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { stopAll(); setResult(null); setStarted(false); setSubject(''); setQi(0); qiRef.current = 0; setAnswers([]); answersRef.current = []; setAnswer(''); setFeedback(null); setFlow('idle'); }}>Practise again</button>
      </div>
    );
  }
  if (!started) {
    return (
      <div className="card">
        <h2>🎓 Teacher Interview</h2>
        <p className="muted">Interview at an international school, with Ms. Carter from HR. Choose the vacancy subject, then answer 11 questions across four phases — with live feedback and model answers.</p>
        <p className="muted">Good luck, {first} — take a breath, smile, and answer in full sentences.</p>
        <div className="notice" style={{ marginTop: 10 }}>
          <b>🎙️ Hands-free interview:</b> tap “Start interview” once — Ms. Carter asks each question out loud, you just talk. When you finish answering and stay quiet for about 5 seconds, she moves to the next question by herself. No buttons to tap.
          {!srSupported() && <div style={{ marginTop: 6 }}>⚠️ This browser does not support voice recognition (for example iPhone Safari) — you can answer by typing instead, in manual mode.</div>}
        </div>
        {micError && <div className="error" style={{ marginTop: 8 }}>{micError}</div>}
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
          <input type="checkbox" checked={autoMode} disabled={!srSupported()} onChange={(e) => setAutoMode(e.target.checked)} />
          Hands-free mode — Ms. Carter asks, I just talk (needs microphone + Chrome on Android/desktop)
        </label>
        {!autoMode && <p className="small" style={{ marginTop: 4 }}>Manual mode: you tap the microphone for each answer and “Next question” yourself.</p>}
        <InterviewRoom3D subject={subject || 'Teacher Interview'} phase="Welcome" questionNo={1} totalQuestions={questions.length} focus="carter" expression="greeting" lite={lite3D} fallback={<InterviewScene candidateName={first} />} />
        {resumeDraft && (
          <div className="notice" style={{ marginTop: 10 }}>
            <b>Continue where you stopped?</b> {INTERVIEW_SUBJECTS.includes(resumeDraft.subject) ? resumeDraft.subject : 'Science'}, question {(resumeDraft.qi || 0) + 1} of {questions.length} — your answers so far are saved.
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-sm" onClick={resume}>Continue →</button>
              <button className="btn ghost btn-sm" onClick={() => { clearDraft(); setResumeDraft(null); }}>Discard & start over</button>
            </div>
          </div>
        )}
        <label style={{ display: 'block', marginTop: 12 }}>Pick a vacancy subject</label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
          {INTERVIEW_SUBJECTS.map((s) => (
            <button key={s} className={`btn btn-sm ${subject === s ? '' : 'ghost'}`} onClick={() => setSubject(s)}>{s}</button>
          ))}
        </div>
        <button className="btn coral block" style={{ marginTop: 14 }} disabled={!subject} onClick={startInterview}>▶ Start interview{autoMode ? ' — hands-free' : ''}</button>
      </div>
    );
  }
  return (
    <div className="card">
      <InterviewRoom3D
        subject={subject}
        phase={q.phase}
        questionNo={qi + 1}
        totalQuestions={questions.length}
        focus={feedback ? 'carter' : (answer ? 'candidate' : 'carter')}
        expression={feedback ? (feedback.overall >= 90 ? 'celebrate' : feedback.overall >= 70 ? 'correct' : feedback.overall < 40 ? 'wrong' : 'smile') : (answer ? 'listening' : 'your-turn')}
        lite={lite3D}
        fallback={<InterviewScene candidateName={first} />}
      />
      <div className="bar" role="progressbar" aria-valuenow={qi + 1} aria-valuemin={1} aria-valuemax={questions.length} aria-label="Interview progress"><i style={{ width: `${((qi + 1) / questions.length) * 100}%` }} /></div>
      <p className="small" style={{ marginTop: 4 }}>Question {qi + 1} of {questions.length} — your answers save after every question.</p>
      <p style={{ marginTop: 10 }}><span className="pill">{subject}</span><span className="pill">{q.phase}</span><span className="pill">Question {qi + 1} of {questions.length}</span></p>
      <h2 style={{ fontSize: 19 }}>{q.q}</h2>
      {autoMode && !feedback && (
        <div>
          <div className="notice" role="status" aria-live="polite" style={{ marginTop: 8 }}>
            {flow === 'carter' && <>🗣️ <b>Ms. Carter is speaking…</b> listen to the question.</>}
            {flow === 'listening' && answer.trim() === '' && <>🎙️ <b>Listening…</b> just talk — answer in your own words. If you say nothing for {noSpeechLeft}s, Ms. Carter will gently prompt you.</>}
            {flow === 'listening' && answer.trim() !== '' && <>🎙️ <b>Listening…</b> keep talking, or pause and she will move on.</>}
            {flow === 'countdown' && <>⏳ <b>You paused — moving to the next question in {silenceLeft}s…</b> keep talking if you want to add more.</>}
            {flow === 'prompting' && <>💬 <b>Ms. Carter is checking in…</b></>}
            {flow === 'feedback' && <>✅ <b>Answer saved</b> — next question in {advanceIn}s…</>}
            {flow === 'idle' && <>🎙️ Hands-free is paused.</>}
          </div>
          {flow === 'countdown' && (
            <div className="bar" role="progressbar" aria-valuenow={5 - silenceLeft} aria-valuemin={0} aria-valuemax={5} aria-label="Silence countdown"><i style={{ width: `${((5 - silenceLeft) / 5) * 100}%` }} /></div>
          )}
          {(flow === 'listening' || flow === 'countdown') && (
            <div className="notice" style={{ marginTop: 8 }}>
              <b>🎙️ I heard:</b> {answer.trim() ? <span>“{answer}”</span> : <span className="muted">nothing yet…</span>}
              {liveHeard && <i style={{ color: '#0f766e' }}> {liveHeard}</i>}
            </div>
          )}
          {micError && <div className="error" style={{ marginTop: 8 }}>{micError}</div>}
        </div>
      )}
      {autoMode ? (
        <button className="btn soft btn-sm" onClick={() => askQuestion(qi)}>🔊 Repeat the question</button>
      ) : (
        <button className="btn soft btn-sm" onClick={() => speak(q.q)}>🔊 Hear Ms. Carter</button>
      )}
      <textarea className="textarea" rows={3} value={answer} readOnly={autoMode && !feedback} onChange={(e) => { setAnswer(e.target.value); setAnswerVia('typed'); }} placeholder={autoMode ? 'Your answer appears here as you speak…' : 'Answer by typing, or tap the microphone…'} />
      {autoMode ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" disabled={flow === 'feedback' || flow === 'done'} onClick={skipQuestion}>⏭ Skip question</button>
          <button className="btn ghost" onClick={() => switchToManual('')}>✋ Switch to manual mode</button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn coral" onClick={record}>{listening ? '● Listening…' : '🎤 Answer by voice'}</button>
          <button className="btn" disabled={!!feedback} onClick={submitAnswer}>Get live feedback</button>
          {srSupported() && <button className="btn ghost" onClick={() => { setAutoMode(true); askQuestion(qi); }}>🎙️ Turn hands-free on</button>}
        </div>
      )}
      {ivErr && <div className="error">{ivErr}</div>}
      {feedback && (
        <div style={{ marginTop: 12 }}>
          <h3>Live feedback — {feedback.overall}/100</h3>
          {feedback.repeated && <div className="error">You used this exact answer for an earlier question — interviewers notice repetition. Give this question its own answer and example.</div>}
          {!feedback.offTopic && !feedback.gibberish && !feedback.repeated && feedback.overall < 25 && <div className="error">That answer was too short or unclear to score — Ms. Carter could not use it. Answer the question in 2–3 full sentences with a real example, then compare with the model answer below.</div>}
          {!feedback.offTopic && !feedback.gibberish && !feedback.repeated && feedback.overall >= 25 && feedback.overall < 55 && <div className="notice">A fair start — now add more detail: give an example and a reason, then read the model answer below.</div>}
          {feedback.offTopic && <div className="error">That answer is not about the question — read the question again and answer that topic.</div>}
          {feedback.gibberish && <div className="error">That answer did not read as English, so it scored near 0. Answer in full, real sentences.</div>}
          {feedback.pronunciation === null && <p className="small">Pronunciation is not assessed for typed answers — it is only scored from real speech.</p>}
          {[['Pronunciation', feedback.pronunciation], ['Fluency', feedback.fluency], ['Grammar', feedback.grammar], ['Vocabulary', feedback.vocabulary]].filter(([, v]) => v !== null && v !== undefined).map(([lbl, v]) => (
            <div key={lbl} className="meter-row"><span className="lbl">{lbl}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
          ))}
          <p className="muted"><b>Model answer:</b> “{q.model}”</p>
          <button className="btn soft btn-sm" onClick={() => speak(q.model)}>🔊 Hear the model answer</button>
          <ul>{feedback.tips.slice(0, 3).map((t, i) => <li key={i} className="small">{t}</li>)}</ul>
          {autoMode ? (
            <div>
              <p className="small" style={{ marginTop: 8 }}>✅ Answer saved — {qi + 1 < questions.length ? `next question in ${advanceIn}s…` : 'finishing up…'} Ms. Carter will ask it herself.</p>
              <button className="btn block" onClick={autoAdvance}>{qi + 1 < questions.length ? 'Next question now →' : 'Finish interview & get my scores'}</button>
            </div>
          ) : (
            <button className="btn block" onClick={next}>{qi + 1 < questions.length ? 'Next question →' : 'Finish interview & get my scores'}</button>
          )}
        </div>
      )}
    </div>
  );
}
