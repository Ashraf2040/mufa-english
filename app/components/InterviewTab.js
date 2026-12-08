'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { INTERVIEW_SUBJECTS, interviewQuestionsFor } from '../data/content';
import { INTERVIEW_TYPES, INTERVIEW_DIFFICULTIES, interviewBank, interviewTitle, followUpFor, welcomeLine, closingLine } from '../data/interviews';
import { assessInterviewAnswer } from '../lib/assess';
import { firstName } from '../lib/personalize';
import { api } from '../lib/api';
import { humanError } from '../lib/human-error';
import { speak, stopSpeak, getRecognizer, srSupported } from '../lib/speech';
import { InterviewScene } from './Avatar';
import OverheadRoom from './OverheadRoom';
import PhotoPicker from './PhotoPicker';
import InterviewQuiz from './InterviewQuiz';

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function InterviewTab({ user, progress, refresh, onReport, lite3D }) {
  const first = firstName(user);
  const [ivType, setIvType] = useState('teaching');
  const [difficulty, setDifficulty] = useState('standard');
  const [subject, setSubject] = useState('');
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState('questions'); // 'welcome' | 'questions' | 'closing'
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answerVia, setAnswerVia] = useState('typed');
  const [ivErr, setIvErr] = useState('');
  const [listening, setListening] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [followUp, setFollowUp] = useState(null); // { text } while Reham waits for more
  const [result, setResult] = useState(null);
  const [finalIv, setFinalIv] = useState(null);
  const [skipQuiz, setSkipQuiz] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [resumeDraft, setResumeDraft] = useState(null);
  // --- Hands-free interview engine ---
  const [autoMode, setAutoModeState] = useState(() => srSupported());
  const [flow, setFlowState] = useState('idle');
  const [liveHeard, setLiveHeard] = useState('');
  const [silenceLeft, setSilenceLeft] = useState(5);
  const [noSpeechLeft, setNoSpeechLeft] = useState(20);
  const [advanceIn, setAdvanceIn] = useState(0);
  const [micError, setMicError] = useState('');
  // HUD timers
  const [elapsed, setElapsed] = useState(0);
  const [qElapsed, setQElapsed] = useState(0);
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
  const startTsRef = useRef(0);
  const followUpUsedRef = useRef(-1); // qi that already had its one follow-up
  const combineRef = useRef(null); // { text, via } of the first answer while a follow-up is open
  const pendingNextRef = useRef(null); // 'questions' after welcome, 'finish' after closing
  // Voice recording for replay (device only, never uploaded).
  const micStreamRef = useRef(null);
  const recorderRef = useRef(null);
  const audioRef = useRef({}); // qi -> blob URL
  const [audioUrls, setAudioUrls] = useState({});
  const difficultyRef = useRef('standard');
  const stageRef = useRef('questions');
  function setFlow(f) { flowRef.current = f; setFlowState(f); }
  function setAutoMode(v) { autoModeRef.current = v; setAutoModeState(v); }
  function setStageBoth(s) { stageRef.current = s; setStage(s); }
  const typeMeta = INTERVIEW_TYPES.find((t) => t.id === ivType);
  const questions = interviewBank(ivType, interviewQuestionsFor(subject));
  const q = questions[qi];
  const title = interviewTitle(ivType, subject);

  useEffect(() => {
    try {
      const d = window.localStorage.getItem('mufa-interview-draft');
      if (d) setResumeDraft(JSON.parse(d));
    } catch (e) {}
  }, []);
  // HUD clock.
  useEffect(() => {
    if (!started || result) return undefined;
    const t = setInterval(() => {
      setElapsed(startTsRef.current ? (Date.now() - startTsRef.current) / 1000 : 0);
      setQElapsed(questionStartRef.current ? (Date.now() - questionStartRef.current) / 1000 : 0);
    }, 1000);
    return () => clearInterval(t);
  }, [started, result]);
  function saveDraft(payload) {
    try { window.localStorage.setItem('mufa-interview-draft', JSON.stringify(payload)); } catch (e) {}
  }
  function clearDraft() { try { window.localStorage.removeItem('mufa-interview-draft'); } catch (e) {} }
  function resume() {
    if (!resumeDraft) return;
    const d = resumeDraft;
    setIvType(d.type && INTERVIEW_TYPES.some((t) => t.id === d.type) ? d.type : 'teaching');
    setDifficulty(d.difficulty === 'challenging' ? 'challenging' : 'standard');
    difficultyRef.current = d.difficulty === 'challenging' ? 'challenging' : 'standard';
    setSubject(INTERVIEW_SUBJECTS.includes(d.subject) ? d.subject : (d.type === 'teaching' ? 'Science' : ''));
    setAnswers(d.answers || []); answersRef.current = d.answers || [];
    setQi(d.qi || 0); qiRef.current = d.qi || 0;
    setStageBoth('questions');
    startTsRef.current = Date.now();
    setStarted(true);
    setResumeDraft(null);
  }

  // --- Voice recording (replay in the final report; device only) ---
  async function ensureMicStream() {
    if (micStreamRef.current) return micStreamRef.current;
    try {
      micStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) { micStreamRef.current = null; }
    return micStreamRef.current;
  }
  function startRecording() {
    try {
      const stream = micStreamRef.current;
      if (!stream || typeof MediaRecorder === 'undefined') return;
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        if (!chunks.length) return;
        const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        audioRef.current[qiRef.current] = url;
        setAudioUrls((m) => ({ ...m, [qiRef.current]: url }));
      };
      recorderRef.current = rec;
      rec.start();
    } catch (e) {}
  }
  function stopRecording() {
    try { if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop(); } catch (e) {}
    recorderRef.current = null;
  }
  function releaseMic() {
    try { micStreamRef.current && micStreamRef.current.getTracks().forEach((t) => t.stop()); } catch (e) {}
    micStreamRef.current = null;
  }

  function record() {
    const r = getRecognizer();
    if (!r) { setAnswer('Voice recognition is not available — please type your answer.'); return; }
    ensureMicStream().then(() => startRecording());
    setListening(true);
    r.onresult = (e) => { setAnswer(e.results[0][0].transcript); setAnswerVia('voice'); setListening(false); stopRecording(); };
    r.onerror = () => { setListening(false); stopRecording(); };
    r.onend = () => { setListening(false); stopRecording(); };
    r.start();
  }

  // Score + save one answer. A follow-up re-score REPLACES the pending
  // entry with the combined answer, so the report shows the full one.
  function recordAnswer(text, via, qObj, qiVal) {
    const a = assessInterviewAnswer(text, qObj.q, qObj.model, via, answersRef.current.map((x) => x.answer));
    setFeedback(a);
    const entry = { q: qObj.q, phase: qObj.phase, answer: text, model: qObj.model, via, score: a.overall };
    let nextAnswers;
    if (combineRef.current && answersRef.current.length && combineRef.current.qi === qiVal) {
      nextAnswers = [...answersRef.current.slice(0, -1), entry];
      combineRef.current = null;
    } else {
      nextAnswers = [...answersRef.current, entry];
    }
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    saveDraft({ type: ivType, difficulty, subject, qi: qiVal, answers: nextAnswers });
    return a;
  }
  function submitAnswer() {
    if (!answer.trim()) { setIvErr('Type or say your answer first.'); return; }
    setIvErr('');
    stopRecording();
    const a0 = combineRef.current && combineRef.current.qi === qi ? combineRef.current.text + ' ' : '';
    recordAnswer(a0 + answer, answerVia, q, qi);
    // Manual mode: honour the smart follow-up too — show Reham's
    // probe, clear the box for the fuller answer, and let the combined
    // re-score replace this entry (recordAnswer handles combineRef).
    if (maybeFollowUp(qi, answer)) {
      const fu = followUpFor(qi, difficultyRef.current === 'challenging');
      setFollowUp({ text: fu });
      setAnswer('');
      setFeedback(null);
      speak(fu);
    }
  }
  // After an answer is scored: a thin answer earns one follow-up from
  // Reham. Challenging difficulty: every answer earns one.
  function maybeFollowUp(qiVal, lastText) {
    const words = (lastText || '').trim().split(/\s+/).filter(Boolean).length;
    const want = difficultyRef.current === 'challenging' || words < 18;
    if (!want || followUpUsedRef.current === qiVal) return false;
    followUpUsedRef.current = qiVal;
    combineRef.current = { qi: qiVal, text: (combineRef.current && combineRef.current.qi === qiVal ? combineRef.current.text + ' ' : '') + (lastText || '').trim() };
    return true;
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
    stopRecording();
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
    setAnswer(''); setAnswerVia('typed'); setFeedback(null); setIvErr(''); setFollowUp(null);
    finalRef.current = ''; setLiveHeard('');
    lastSpeechRef.current = 0;
    questionStartRef.current = Date.now();
    promptedRef.current = false;
    setSilenceLeft(5); setNoSpeechLeft(20);
    const qq = questions[idx];
    if (!qq) return;
    setFlow('carter');
    stopListening();
    speak(qq.q, () => {
      if (askTokenRef.current !== token) return;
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
      startRecording();
    } catch (e) {
      switchToManual('Voice recognition could not start in this browser — answer by typing instead (manual mode).');
      return;
    }
    if (watchRef.current) clearInterval(watchRef.current);
    watchRef.current = setInterval(tickWatcher, 500);
  }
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
        questionStartRef.current = Date.now() - 20000;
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
    stopRecording();
    const text = finalRef.current.trim();
    setAnswer(text);
    setAnswerVia('voice');
    finalRef.current = '';

    // Welcome stage: short unscored exchange, then the real questions.
    if (stageRef.current === 'welcome') {
      setFlow('carter');
      speak('Lovely. Let us begin.', () => {
        if (!autoModeRef.current) return;
        setStageBoth('questions');
        askQuestion(0);
      });
      return;
    }

    const qiNow = qiRef.current;
    const combined = combineRef.current && combineRef.current.qi === qiNow ? combineRef.current.text + ' ' + text : text;
    const hadFollowUpOpen = !!(combineRef.current && combineRef.current.qi === qiNow);
    recordAnswer(combined, 'voice', questions[qiNow], qiNow);

    // One smart follow-up before advancing.
    if (!hadFollowUpOpen && maybeFollowUp(qiNow, text)) {
      const fu = followUpFor(qiNow, difficultyRef.current === 'challenging');
      setFollowUp({ text: fu });
      setFeedback(null);
      setFlow('carter');
      speak(fu, () => {
        if (!autoModeRef.current) return;
        finalRef.current = '';
        questionStartRef.current = Date.now();
        promptedRef.current = true; // no second "shall I move on" prompt
        beginListening();
      });
      return;
    }
    setFollowUp(null);
    afterAnswerAdvance(qiNow);
  }
  function afterAnswerAdvance(qiNow) {
    setFlow('feedback');
    setAdvanceIn(7);
    advanceTickRef.current = setInterval(() => setAdvanceIn((v) => Math.max(0, v - 1)), 1000);
    advanceTimerRef.current = setTimeout(() => autoAdvance(), 7000);
  }
  function autoAdvance() {
    clearAdvanceTimers();
    const nextQi = qiRef.current + 1;
    if (nextQi < questions.length) { askQuestion(nextQi); return; }
    // Closing stage: Reham wraps up like a real interview.
    setStageBoth('closing');
    setFlow('carter');
    speak(closingLine(ivType, first), () => finishInterview());
  }
  async function finishInterview() {
    setFlow('done');
    stopAll();
    try {
      const d = await api('/api/interviews', { method: 'POST', body: JSON.stringify({ subject: title, type: ivType, difficulty, answers: answersRef.current }) });
      setResult(d.interview);
      clearDraft();
      refresh();
    } catch (e) { setIvErr(humanError(e.message)); setFlow('idle'); }
  }
  function endNow() {
    setConfirmEnd(false);
    stopAll(); releaseMic();
    if (answersRef.current.length > 0) { finishInterview(); return; }
    clearDraft(); setStarted(false); setFlow('idle'); setQi(0); qiRef.current = 0; setAnswer(''); setFeedback(null); setFollowUp(null);
  }
  function skipQuestion() {
    if (flowRef.current === 'feedback' || flowRef.current === 'done') return;
    submitAuto();
  }
  async function startInterview() {
    setIvErr(''); setMicError('');
    difficultyRef.current = difficulty;
    startTsRef.current = Date.now();
    followUpUsedRef.current = -1;
    combineRef.current = null;
    audioRef.current = {}; setAudioUrls({});
    if (autoModeRef.current && srSupported()) {
      const stream = await ensureMicStream();
      if (!stream) {
        setMicError('Microphone access was denied, so hands-free voice is off — you can type your answers instead (manual mode).');
        setAutoMode(false);
      }
    }
    setStarted(true);
  }
  // Kick off the flow once the room opens (first start or resume).
  useEffect(() => {
    if (!started || result) return;
    if (stageRef.current === 'welcome') {
      if (autoModeRef.current && srSupported()) {
        setFlow('carter');
        speak(welcomeLine(ivType, first, title), () => {
          if (!autoModeRef.current) return;
          finalRef.current = '';
          questionStartRef.current = Date.now();
          beginListening();
        });
      }
    } else if (autoModeRef.current && srSupported()) {
      askQuestion(qiRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);
  // Never leave the mic, recorder or Reham's voice running after leaving the tab.
  useEffect(() => () => { stopAll(); releaseMic(); Object.values(audioRef.current).forEach((u) => URL.revokeObjectURL(u)); }, []);
  // Manual-mode welcome continue.
  function manualBegin() {
    setStageBoth('questions');
    questionStartRef.current = Date.now();
  }
  async function next() {
    stopRecording();
    if (qi + 1 < questions.length) { setQi(qi + 1); qiRef.current = qi + 1; setAnswer(''); setAnswerVia('typed'); setFeedback(null); setFollowUp(null); questionStartRef.current = Date.now(); return; }
    setStageBoth('closing');
  }
  if (result && !finalIv && !skipQuiz) {
    return <InterviewQuiz result={result} onDone={(iv) => { setFinalIv(iv); refresh(); }} onSkip={() => setSkipQuiz(true)} />;
  }
  if (result) {
    const fin = finalIv || result;
    return (
      <div className="card center">
        {fin.quiz && (
          <div className="card" style={{ background: 'var(--tint)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)' }}>FINAL EVALUATION</div>
            <p style={{ fontSize: 44, fontWeight: 900, color: 'var(--accent)', margin: '4px 0' }}>{fin.final} / 100</p>
            <div className="meter-row"><span className="lbl">🎤 Interview (60%)</span><div className="meter"><i style={{ width: `${fin.overall}%` }} /></div><b>{fin.overall}</b></div>
            <div className="meter-row"><span className="lbl">📝 {fin.quiz.subject} quiz (40%)</span><div className="meter"><i style={{ width: `${fin.quiz.pct}%` }} /></div><b>{fin.quiz.pct}</b></div>
            <p className="small muted">Quiz: {fin.quiz.correct} of {fin.quiz.total} correct.</p>
          </div>
        )}
        {!fin.quiz && <p className="small muted">Quiz skipped, so this is the interview score only.</p>}
        <div style={{ fontSize: 44 }}>🎓</div>
        <h2>Interview complete!</h2>
        <p className="muted">{INTERVIEW_TYPES.find((t) => t.id === result.type)?.label || 'Interview'}{result.subject && result.subject !== (INTERVIEW_TYPES.find((t) => t.id === result.type)?.label) ? ` — ${result.subject}` : ''} • with Reham • {result.difficulty === 'challenging' ? 'Challenging' : 'Standard'}</p>
        <p style={{ fontSize: 34, fontWeight: 900, color: 'var(--accent)' }}>{result.overall} / 100</p>
        {Object.entries(result.perPhase).map(([k, v]) => (
          <div key={k} className="meter-row"><span className="lbl">{k}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
        ))}
        <div style={{ textAlign: 'left' }}>
          <h3>Skills</h3>
          {Object.entries(result.skills).filter(([, v]) => typeof v === 'number').map(([k, v]) => (
            <div key={k} className="meter-row"><span className="lbl" style={{ textTransform: 'capitalize' }}>{k}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
          ))}
          {result.skills.pronunciation === null && <p className="small">Pronunciation was not assessed — your answers were typed. Answer by voice to get a pronunciation score.</p>}
          <h3>Question by question</h3>
          {result.answers.map((a, i) => (
            <details key={i} className="small" style={{ marginBottom: 6, textAlign: 'left', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px' }}>
              <summary style={{ cursor: 'pointer' }}>
                <b>Q{i + 1}</b> — {a.score}/100 {a.repeated ? ' • repeated' : ''}{a.gibberish ? ' • not English' : ''}{!(a.answer || '').trim() ? ' • not answered' : ''}
              </summary>
              <p style={{ marginTop: 6 }}><b>{a.q}</b></p>
              <p className="muted">Your answer: “{a.answer || '—'}”</p>
              <p className="muted">Model: “{a.model || ''}”</p>
              {audioUrls[i] && (
                <audio controls src={audioUrls[i]} style={{ width: '100%', marginTop: 4 }} />
              )}
            </details>
          ))}
          <h3>Reham&apos;s tips</h3>
          <ul>{result.tips.map((t, i) => <li key={i} className="small">{t}</li>)}</ul>
          <p className="small muted">Voice recordings stay on this device for this session only — they are never uploaded.</p>
        </div>
        <button className="btn block" onClick={() => onReport({ title: `${(INTERVIEW_TYPES.find((t) => t.id === result.type)?.label) || 'Interview'} Report — ${result.subject}`, score: result.overall, rows: [['Type', (INTERVIEW_TYPES.find((t) => t.id === result.type)?.label) || 'Interview'], ['Subject', result.subject], ['Difficulty', result.difficulty === 'challenging' ? 'Challenging' : 'Standard'], ['Interviewer', 'Reham (HR)'], ['Overall', `${result.overall} / 100`], ...Object.entries(result.perPhase).map(([k, v]) => [`Phase: ${k}`, `${v} / 100`]), ...Object.entries(result.skills).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k[0].toUpperCase() + k.slice(1), `${v} / 100`])], strengths: result.overall >= 70 ? ['Confident, clear answers with good examples.', 'Strong structure across all phases.'] : ['You completed every question of the interview.'], improvements: ['Add a concrete example to every answer.', 'Practise the follow-up questions — detail wins interviews.'], tips: result.tips })}>📄 View / Print Report</button>
        <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { stopAll(); releaseMic(); setResult(null); setFinalIv(null); setSkipQuiz(false); setStarted(false); setSubject(''); setIvType('teaching'); setDifficulty('standard'); setQi(0); qiRef.current = 0; setAnswers([]); answersRef.current = []; setAnswer(''); setFeedback(null); setFlow('idle'); setStageBoth('questions'); }}>Practise again</button>
      </div>
    );
  }
  if (!started) {
    return (
      <div className="card">
        <h2>🎓 Interview practice</h2>
        <p className="muted">A real interview with stages: welcome, questions, smart follow-ups and a proper goodbye — with Reham. Pick the interview type and difficulty, then answer out loud or by typing.</p>
        <p className="muted">Good luck, {first} — take a breath, smile, and answer in full sentences.</p>
        <div className="notice" style={{ marginTop: 10 }}>
          <b>🎙️ Hands-free interview:</b> tap “Start interview” once — Reham greets you, asks each question out loud, follows up when an answer is too short, and closes the interview herself. When you finish answering and stay quiet for about 5 seconds, she moves on. No buttons to tap. Your voice answers are recorded ON THIS DEVICE so you can replay them in your report — they are never uploaded.
          {!srSupported() && <div style={{ marginTop: 6 }}>⚠️ This browser does not support voice recognition (for example iPhone Safari) — you can answer by typing instead, in manual mode.</div>}
        </div>
        {micError && <div className="error" style={{ marginTop: 8 }}>{micError}</div>}
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
          <input type="checkbox" checked={autoMode} disabled={!srSupported()} onChange={(e) => setAutoMode(e.target.checked)} />
          Hands-free mode — Reham asks, I just talk (needs microphone + Chrome on Android/desktop)
        </label>
        {!autoMode && <p className="small" style={{ marginTop: 4 }}>Manual mode: you tap the microphone for each answer and “Next question” yourself.</p>}
        <OverheadRoom name={first}  subject={title} phase="Welcome" questionNo={1} totalQuestions={questions.length} focus="carter" expression="greeting" lite={lite3D} fallback={<InterviewScene candidateName={first} />} />
        {resumeDraft && (
          <div className="notice" style={{ marginTop: 10 }}>
            <b>Continue where you stopped?</b> {interviewTitle(resumeDraft.type || 'teaching', resumeDraft.subject)}, question {(resumeDraft.qi || 0) + 1} — your answers so far are saved.
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-sm" onClick={resume}>Continue →</button>
              <button className="btn ghost btn-sm" onClick={() => { clearDraft(); setResumeDraft(null); }}>Discard & start over</button>
            </div>
          </div>
        )}
        <label style={{ display: 'block', marginTop: 12 }}>Interview type</label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
          {INTERVIEW_TYPES.map((t) => (
            <button key={t.id} className={`btn btn-sm ${ivType === t.id ? '' : 'ghost'}`} onClick={() => setIvType(t.id)}>{t.label}</button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 4 }}>{typeMeta?.blurb}</p>
        <label style={{ display: 'block', marginTop: 10 }}>Difficulty</label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
          {INTERVIEW_DIFFICULTIES.map((d) => (
            <button key={d.id} className={`btn btn-sm ${difficulty === d.id ? '' : 'ghost'}`} onClick={() => setDifficulty(d.id)}>{d.label}</button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 4 }}>{INTERVIEW_DIFFICULTIES.find((d) => d.id === difficulty)?.blurb}</p>
        {ivType === 'teaching' && (
          <div>
            <label style={{ display: 'block', marginTop: 10 }}>Pick a vacancy subject</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              {INTERVIEW_SUBJECTS.map((s) => (
                <button key={s} className={`btn btn-sm ${subject === s ? '' : 'ghost'}`} onClick={() => setSubject(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        <PhotoPicker />
        <button className="btn coral block" style={{ marginTop: 14 }} disabled={ivType === 'teaching' && !subject} onClick={startInterview}>▶ Start interview{autoMode ? ' — hands-free' : ''}</button>
      </div>
    );
  }

  // Welcome stage (manual mode renders a simple card; auto mode runs itself).
  if (stage === 'welcome') {
    return (
      <div className="card">
        <Hud elapsed={elapsed} qElapsed={qElapsed} qi={0} total={questions.length} stage="Welcome" difficulty={difficulty} />
        <OverheadRoom name={first}  subject={title} phase="Welcome" questionNo={1} totalQuestions={questions.length} focus="carter" expression="greeting" lite={lite3D} fallback={<InterviewScene candidateName={first} />} />
        <h2 style={{ fontSize: 19, marginTop: 10 }}>{welcomeLine(ivType, first, title)}</h2>
        {autoMode ? (
          <div className="notice" role="status" aria-live="polite" style={{ marginTop: 8 }}>
            {flow === 'carter' && <>🗣️ <b>Reham is speaking…</b></>}
            {flow === 'listening' && <>🎙️ <b>Listening…</b> say hello and a sentence about your day.</>}
            {flow === 'countdown' && <>⏳ Moving on in {silenceLeft}s…</>}
          </div>
        ) : (
          <div>
            <textarea className="textarea" rows={2} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Say hello — for example: I'm very well, thank you. Happy to be here." />
            <button className="btn block" onClick={() => { setAnswer(''); manualBegin(); }}>Answer & begin the interview →</button>
          </div>
        )}
      </div>
    );
  }

  // Closing stage (manual mode card; auto mode speaks then finishes).
  if (stage === 'closing' && !autoMode) {
    return (
      <div className="card">
        <Hud elapsed={elapsed} qElapsed={qElapsed} qi={questions.length - 1} total={questions.length} stage="Closing" difficulty={difficulty} />
        <OverheadRoom name={first}  subject={title} phase="Closing" questionNo={questions.length} totalQuestions={questions.length} focus="carter" expression="celebrate" lite={lite3D} fallback={<InterviewScene candidateName={first} />} />
        <h2 style={{ fontSize: 19, marginTop: 10 }}>{closingLine(ivType, first)}</h2>
        <button className="btn soft btn-sm" onClick={() => speak(closingLine(ivType, first))}>🔊 Hear Reham</button>
        <button className="btn coral block" style={{ marginTop: 10 }} onClick={finishInterview}>Finish interview & get my scores</button>
      </div>
    );
  }

  return (
    <div className="card">
      <Hud elapsed={elapsed} qElapsed={qElapsed} qi={qi} total={questions.length} stage={followUp ? 'Follow-up' : q.phase} difficulty={difficulty} />
      <OverheadRoom name={first} 
        subject={title}
        phase={followUp ? 'Follow-up' : q.phase}
        questionNo={qi + 1}
        totalQuestions={questions.length}
        onEnd={() => setConfirmEnd(true)}
        focus={feedback ? 'carter' : (answer ? 'candidate' : 'carter')}
        expression={feedback ? (feedback.overall >= 90 ? 'celebrate' : feedback.overall >= 70 ? 'correct' : feedback.overall < 40 ? 'wrong' : 'smile') : (answer ? 'listening' : 'your-turn')}
        lite={lite3D}
        fallback={<InterviewScene candidateName={first} />}
      />
      {confirmEnd && (
        <div className="notice" style={{ margin: '10px 0' }} role="alertdialog" aria-label="End the interview?">
          <b>End the interview now?</b>
          <p className="small" style={{ margin: '4px 0 8px' }}>{answersRef.current.length > 0 ? `Your ${answersRef.current.length} saved answer(s) will be scored, then you take the quiz.` : 'You have not answered a question yet, so nothing will be scored.'}</p>
          <button className="btn coral btn-sm" onClick={endNow}>Yes, end it</button>
          <button className="btn ghost btn-sm" style={{ marginLeft: 6 }} onClick={() => setConfirmEnd(false)}>Keep going</button>
        </div>
      )}
      <div className="bar" role="progressbar" aria-valuenow={qi + 1} aria-valuemin={1} aria-valuemax={questions.length} aria-label="Interview progress"><i style={{ width: `${((qi + 1) / questions.length) * 100}%` }} /></div>
      <p className="small" style={{ marginTop: 4 }}>Question {qi + 1} of {questions.length} — your answers save after every question.</p>
      <p style={{ marginTop: 10 }}><span className="pill">{title}</span><span className="pill">{q.phase}</span><span className="pill">Question {qi + 1} of {questions.length}</span>{difficulty === 'challenging' && <span className="pill">Challenging</span>}</p>
      <h2 style={{ fontSize: 19 }}>{followUp ? followUp.text : q.q}</h2>
      {followUp && <p className="small muted">Reham wants more detail before moving on.</p>}
      {autoMode && !feedback && (
        <div>
          <div className="notice" role="status" aria-live="polite" style={{ marginTop: 8 }}>
            {flow === 'carter' && <>🗣️ <b>Reham is speaking…</b> listen carefully.</>}
            {flow === 'listening' && answer.trim() === '' && <>🎙️ <b>Listening…</b> just talk — answer in your own words. If you say nothing for {noSpeechLeft}s, Reham will gently prompt you.</>}
            {flow === 'listening' && answer.trim() !== '' && <>🎙️ <b>Listening…</b> keep talking, or pause and she will move on.</>}
            {flow === 'countdown' && <>⏳ <b>You paused — moving on in {silenceLeft}s…</b> keep talking if you want to add more.</>}
            {flow === 'prompting' && <>💬 <b>Reham is checking in…</b></>}
            {flow === 'feedback' && <>✅ <b>Answer saved</b> — next question in {advanceIn}s…</>}
            {flow === 'idle' && <>🎙️ Hands-free is paused.</>}
          </div>
          {flow === 'countdown' && (
            <div className="bar" role="progressbar" aria-valuenow={5 - silenceLeft} aria-valuemin={0} aria-valuemax={5} aria-label="Silence countdown"><i style={{ width: `${((5 - silenceLeft) / 5) * 100}%` }} /></div>
          )}
          {(flow === 'listening' || flow === 'countdown') && (
            <div className="notice" style={{ marginTop: 8 }}>
              <b>🎙️ I heard:</b> {answer.trim() ? <span>“{answer}”</span> : <span className="muted">nothing yet…</span>}
              {liveHeard && <i style={{ color: 'var(--accent)' }}> {liveHeard}</i>}
            </div>
          )}
          {micError && <div className="error" style={{ marginTop: 8 }}>{micError}</div>}
        </div>
      )}
      {autoMode ? (
        <button className="btn soft btn-sm" onClick={() => askQuestion(qi)}>🔊 Repeat the question</button>
      ) : (
        <button className="btn soft btn-sm" onClick={() => speak(followUp ? followUp.text : q.q)}>🔊 Hear Reham</button>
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
          {srSupported() && <button className="btn ghost" onClick={() => { setAutoMode(true); if (followUp) { const fu = followUp.text; setFlow('carter'); speak(fu, () => { if (autoModeRef.current) beginListening(); }); } else askQuestion(qi); }}>🎙️ Turn hands-free on</button>}
        </div>
      )}
      {ivErr && <div className="error">{ivErr}</div>}
      {feedback && (
        <div style={{ marginTop: 12 }}>
          <h3>Live feedback — {feedback.overall}/100</h3>
          {feedback.repeated && <div className="error">You used this exact answer for an earlier question — interviewers notice repetition. Give this question its own answer and example.</div>}
          {!feedback.offTopic && !feedback.gibberish && !feedback.repeated && feedback.overall < 25 && <div className="error">That answer was too short or unclear to score — Reham could not use it. Answer the question in 2–3 full sentences with a real example, then compare with the model answer below.</div>}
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
              <p className="small" style={{ marginTop: 8 }}>✅ Answer saved — {qi + 1 < questions.length ? `next question in ${advanceIn}s…` : 'Reham is wrapping up…'}</p>
              <button className="btn block" onClick={autoAdvance}>{qi + 1 < questions.length ? 'Next question now →' : 'Hear the closing →'}</button>
            </div>
          ) : (
            <button className="btn block" onClick={next}>{qi + 1 < questions.length ? 'Next question →' : 'Hear the closing →'}</button>
          )}
        </div>
      )}
    </div>
  );
}

// Interview HUD: elapsed time, question counter, this-question timer,
// current stage and difficulty — the "time is measured" feel of a real
// interview, always visible above the room.
function Hud({ elapsed, qElapsed, qi, total, stage, difficulty }) {
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 12, color: 'var(--muted)', marginBottom: 8 }} role="status" aria-label="Interview timer">
      <span>⏱ {fmt(elapsed)}</span>
      <span>•</span>
      <span>Question {Math.min(qi + 1, total)}/{total}</span>
      <span>•</span>
      <span>this question {fmt(qElapsed)}</span>
      <span>•</span>
      <span>{stage}</span>
      {difficulty === 'challenging' && <span className="pill" style={{ fontSize: 11 }}>Challenging</span>}
    </div>
  );
}
