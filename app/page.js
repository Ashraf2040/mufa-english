'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { LEVELS, LEVEL_INFO, SKILLS, LESSONS, lessonsFor, PHONICS, SITUATIONS, CONVERSATIONS, COACH_QUESTIONS, PRON_STAGES, LIVE_TALKS, INTERVIEW_SUBJECTS, LIVE_TOPICS } from './data/content';
import { INTERVIEW_TYPES, INTERVIEW_DIFFICULTIES, interviewTitle } from './data/interviews';
import { BADGES, earnedBadges, weeklyGoal } from './lib/tokens';
import { miaReplyFor } from './lib/mia';
import { firstName, displaySpeaker } from './lib/personalize';
import { VARIETIES, getVariety, setVariety, varietyOrDefault, audioUrl } from './lib/variety';
import { cleanText } from './lib/safety';
import RealCallRoom, { CreateRoomCard } from './components/RealCallRoom';
import FaceCall from './components/FaceCall';
import { MiaAvatar, InterviewScene, useIsSpeaking } from './components/Avatar';
import { Report } from './components/Report';
const Mia3D = dynamic(() => import('./components/Mia3D'), { ssr: false, loading: () => <MiaAvatar size={84} /> });
const MeetingRoom3D = dynamic(() => import('./components/MeetingRoom3D'), { ssr: false });
import { classifyAttempt } from './lib/attempt';
import { assessAnswer, assessScriptedTurn } from './lib/assess';
import { api } from './lib/api';
import { humanError } from './lib/human-error';
import { speak, stopSpeak, getRecognizer, speechInputMessage, sayReham, isMuted, setMuted, unlockSpeech } from './lib/speech';
import InterviewTab from './components/InterviewTab';
import DialoguePlayer from './components/DialoguePlayer';
import { useLessonAudio, stopLessonAudio } from './lib/useLessonAudio';
import dialogueAudio from './data/dialogueAudio.json';
import dialogueAudioUs from './data/dialogueAudioUs.json';
import PhonicsTab from './components/PhonicsTab';
import GrammarTab from './components/GrammarTab';
import VocabTab from './components/VocabTab';
import PlacementTest from './components/PlacementTest';
import IeltsTab from './components/ielts/IeltsTab';

function levelCompletion(progress, lv) {
  const eligible = LESSONS.filter(l => l.level === lv);
  const total = eligible.length;
  const entries = eligible.map(l => [l.id, progress?.lessons?.[`${l.level}:${l.skill}:${l.id}`]]).filter(([, score]) => Number.isFinite(score));
  const done = entries.length;
  const qualifying = entries.filter(([, v]) => v >= 70).length;
  const avg = entries.length ? Math.round(entries.reduce((a, [, v]) => a + v, 0) / entries.length) : 0;
  return { done, total, qualifying, avg, pct: total ? Math.round((done / total) * 100) : 0 };
}
function explanationFor(lesson, q) {
  const correctText = q.options[q.answer];
  const key = String(correctText).replace(/[^a-z0-9 ]/gi, '').split(/\s+/).filter((w) => w.length >= 3)[0];
  const line = key && lesson.script.find((s) => s.text.toLowerCase().includes(key.toLowerCase()));
  if (line) return `${line.who} says: “${line.text}”`;
  return `The correct answer is “${correctText}”.`;
}
function youtubeId(url) {
  const m = String(url).match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
const TABS = [
  { id: 'home', label: 'Home', ico: '🏠' },
  { id: 'learn', label: 'Learn', ico: '📚' },
  { id: 'coach', label: 'Coach', ico: '💬' },
  { id: 'live', label: 'Live', ico: '🎙️' },
  { id: 'groups', label: 'Groups', ico: '👥' },
  { id: 'progress', label: 'Stats', ico: '📈' },
  { id: 'interview', label: 'Interview', ico: '🎓' },
  { id: 'phonics', label: 'Sounds', ico: '🔤' },
  { id: 'grammar', label: 'Grammar', ico: '📘' },
];

function AuthScreen({ onAuthed, storageError, lite3D }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setErr(''); setInfo(''); setBusy(true);
    try {
      const path = mode === 'signup' ? '/api/auth/signup' : '/api/auth/signin';
      const body = mode === 'signup' ? { name, email, password } : { email, password };
      const d = await api(path, { method: 'POST', body: JSON.stringify(body) });
      onAuthed(d.user);
    } catch (e2) { setErr(humanError(e2.message)); } finally { setBusy(false); }
  }
  async function submitSetPassword(e) {
    e.preventDefault();
    setErr(''); setInfo(''); setBusy(true);
    try {
      const d = await api('/api/auth/set-password', { method: 'POST', body: JSON.stringify({ email, password, confirmPassword }) });
      onAuthed(d.user);
    } catch (e2) { setErr(humanError(e2.message)); } finally { setBusy(false); }
  }
  async function submitForgot(e) {
    e.preventDefault();
    setErr(''); setInfo(''); setBusy(true);
    try {
      const d = await api('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setInfo(d.message || 'If an account exists for that email, a reset link would be sent. Email sending is not set up yet.');
    } catch (e2) { setErr(humanError(e2.message)); } finally { setBusy(false); }
  }
  return (
    <div className="app">
      <div className="topbar"><h1>MUFA <span>English</span></h1><div className="sub">Learn English with Reham — A1 to C1</div></div>
      <div className="main">
        <div className="card center">
          <Mia3D size={110} lite={lite3D} />
          <h2 style={{ marginTop: 8 }}>Hello, I&apos;m Reham!</h2>
          <p className="muted">Your English coach. Lessons, speaking practice, live calls and real interviews — all in one place. Sign in to keep your progress, XP and certificates on every phone.</p>
        </div>
        {storageError && (
          <div className="notice"><b>Storage is not configured yet.</b><br />This app saves accounts and progress in a private Vercel Blob store. The project owner needs to set <b>BLOB_STORE_ID</b> in the Vercel project settings and redeploy. You can still explore the lessons below, but sign-in and saving will not work until then.</div>
        )}
        <div className="card">
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button className={`btn ${mode === 'signin' ? '' : 'ghost'} btn-sm`} style={{ flex: 1 }} onClick={() => { setMode('signin'); setErr(''); setInfo(''); }}>Sign in</button>
            <button className={`btn ${mode === 'signup' ? '' : 'ghost'} btn-sm`} style={{ flex: 1 }} onClick={() => { setMode('signup'); setErr(''); setInfo(''); }}>Sign up</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'signup' && (<><label>Your name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex Brown" /></>)}
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            <label>Password</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required />
            {err && <div className="error">{err}</div>}
            {info && <div className="notice">{info}</div>}
            <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create my account' : 'Sign in'}</button>
          </form>
          {mode === 'signin' && (
            <p className="small center" style={{ marginTop: 12 }}>
              <button className="btn ghost btn-sm" onClick={() => { setMode('forgot'); setErr(''); setInfo(''); }}>Forgot password? / Set a password for an old account</button>
            </p>
          )}
          <p className="small center" style={{ marginTop: 12 }}>Your account keeps your progress, XP and certificates safe on every phone. Sign in with the email and password you created.</p>
        </div>
        {mode === 'forgot' && (
          <div className="card">
            <h3>🔑 Set a first password</h3>
            <p className="muted">For accounts created with the old “Continue with Google” that have <b>no password yet</b>. Enter that Gmail address and choose a new password — your progress, XP and certificates stay exactly as they are. This only works if the account has no password yet: accounts that already have one are refused here, so nobody can take over your account this way.</p>
            <form onSubmit={submitSetPassword}>
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com" required />
              <label>New password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required />
              <label>Confirm new password</label>
              <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Type it again" required />
              {err && <div className="error">{err}</div>}
              <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : 'Set my password & sign in'}</button>
            </form>
            <h3 style={{ marginTop: 18 }}>Forgot your password?</h3>
            <p className="muted">If you already have a password and forgot it, request a reset below. <b>Please note: reset emails are not sent yet</b> — email delivery is not set up for MUFA English, so no email will arrive until an email provider is connected. A secure 1-hour reset link system is ready on the server for when that happens.</p>
            <form onSubmit={submitForgot}>
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              <button className="btn ghost block" disabled={busy}>{busy ? 'Please wait…' : 'Request a password reset'}</button>
            </form>
            {info && <div className="notice" style={{ marginTop: 10 }}>{info}</div>}
            <p className="small center" style={{ marginTop: 12 }}><button className="btn ghost btn-sm" onClick={() => { setMode('signin'); setErr(''); setInfo(''); }}>← Back to sign in</button></p>
          </div>
        )}
        <div className="card">
          <h3>What&apos;s inside</h3>
          <p className="muted">• 5 levels (A1–C1) × 6 skills — 215 lessons and 95 conversation scenarios, with spoken lessons and quizzes<br />• Phonics A–Z with voice practice<br />• Reham&apos;s Coach: 25-question bank, 5 per session, with assessment &amp; tips<br />• 5-stage Transcript Match<br />• Live Talk, Study Groups, Live Call Room with Reham, and a real 2–4 person call room<br />• Teacher Interview practice with Reham<br />• Certificates at 70%+ per level (30 qualifying lesson quizzes), printable reports</p>
        </div>
      </div>
    </div>
  );
}

function LessonPlayer({ lesson, user, onDone, onClose, onReport, lite3D }) {
  const first = firstName(user);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finalResult, setFinalResult] = useState(null);
  const [finished, setFinished] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [dialogue, setDialogue] = useState(false);
  const isReading = lesson.skill === 'Reading';
  const narration = useLessonAudio(lesson.id);
  // Non-Reading lessons ship one recorded scene per lesson (same pipeline as
  // the Real Life dialogues); per-line Listen plays that line's segment.
  // Scene ids are URL-safe slugs of the lesson id (see generate-lesson-audio.mjs).
  const sceneId = lesson.id.replace(/[^a-zA-Z0-9-]+/g, '-');
  const sceneBank = varietyOrDefault() === 'american' ? dialogueAudioUs : dialogueAudio;
  const sceneCues = isReading ? null : sceneBank[sceneId];
  const hasSceneAudio = Array.isArray(sceneCues) && sceneCues.length === lesson.script.length;
  const playLine = (i) => {
    stopSpeak();
    narration.play(`line-${i}`, audioUrl('dialogue-audio', `${sceneId}.mp3`), {
      start: sceneCues[i],
      end: i + 1 < sceneCues.length ? sceneCues[i + 1] : undefined,
    });
  };
  const playReading = (line = null) => {
    stopSpeak();
    const item = lesson.script.length === 1 || line === null ? 'all' : line;
    const f = `${lesson.id}${item === 'all' ? '' : `-${item + 1}`}.mp3`;
    narration.play(item, audioUrl('reading-audio', f));
  };
  const q = lesson.questions[qi];
  function pick(i) {
    if (picked !== null) return;
    setPicked(i);
    setAnswers((prev) => { const a = [...prev]; a[qi] = i; return a; });
  }
  function next() {
    if (qi + 1 < lesson.questions.length) { setQi(qi + 1); setPicked(null); }
    else {
      const all = [...answers]; all[qi] = picked;
      const correct = all.filter((a, idx) => a === lesson.questions[idx].answer).length;
      const score = Math.round((correct / lesson.questions.length) * 100);
      setFinalResult({ score, correct, total: lesson.questions.length, answers: all });
      if (isReading) narration.stop();
      setFinished(true);
      onDone({ score, correct, total: lesson.questions.length, answers: all });
    }
  }
  function listenLine(text) {
    const r = getRecognizer();
    if (!r) { setHeard('Voice recognition is not available in this browser — please type your answer instead.'); return; }
    setListening(true);
    r.onresult = (e) => { setHeard(e.results[0][0].transcript); setListening(false); };
    r.onerror = () => { setListening(false); setHeard('I could not hear you — try again, or type your answer.'); };
    r.onend = () => setListening(false);
    r.start();
  }
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Mia3D size={64} lite={lite3D} expression={finished && finalResult ? (finalResult.score >= 70 ? 'correct' : finalResult.score < 40 ? 'wrong' : 'smile') : 'smile'} />
          <div>
            <p style={{ margin: 0 }}><span className="pill">{lesson.level}</span><span className="pill">{lesson.skill}</span></p>
            <h2 style={{ margin: '4px 0' }}>{lesson.title}</h2>
          </div>
        </div>
        {!finished ? (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0 2px' }}>
              {isReading
                ? lesson.script.length > 1 && <button type="button" className="btn btn-sm" onClick={() => playReading()}>{narration.label('all', '🔊 Listen to the full passage')}</button>
                : <button className="btn btn-sm" onClick={() => setDialogue(true)}>🎭 Play the whole scene</button>}
            </div>
            {(isReading || hasSceneAudio) && <audio ref={narration.audio} preload="none" />}
            {narration.error && <p className="error" role="alert">{narration.error}</p>}
            <div className="script">
              {lesson.script.map((s, i) => (
                <div key={i} className={`bubble ${s.who === 'You' ? 'me' : 'them'}`}>
                  <span className="who">{displaySpeaker(s.who, first)}</span>{s.text}
                  <div style={{ marginTop: 6 }}><button type="button" className="btn soft btn-sm"
                    onClick={() => isReading ? playReading(i) : hasSceneAudio ? playLine(i) : speak(s.text)}>
                    {isReading ? narration.label(lesson.script.length === 1 ? 'all' : i, '🔊 Listen') : hasSceneAudio ? narration.label(`line-${i}`, '🔊 Listen') : '🔊 Listen'}
                  </button></div>
                </div>
              ))}
            </div>
            <p className="small">💡 {lesson.tip}</p>
            {(lesson.skill === 'Pronunciation' || lesson.skill === 'Real Life') && (
              <div className="card" style={{ background: 'var(--tint)' }}>
                <h3>🎤 Say it yourself</h3>
                <p className="muted">Tap the microphone, {first}, and read the lines above out loud.</p>
                <button className={`btn ${listening ? 'coral' : ''}`} onClick={() => listenLine(lesson.script[0]?.text || '')}>{listening ? '● Listening…' : '🎤 Speak'}</button>
                {heard && <p className="muted" style={{ marginTop: 8 }}>You said: “{heard}”</p>}
                <p className="small">No microphone? Read the lines aloud anyway — speaking out loud is the practice.</p>
              </div>
            )}
            <h3>Check your understanding</h3>
            <p><b>Q{qi + 1}.</b> {q.q}</p>
            {q.options.map((o, i) => (
              <button key={i} disabled={picked !== null} onClick={() => pick(i)}
                className={`quiz-opt ${picked === i ? (i === q.answer ? 'right' : 'wrong') : ''} ${picked !== null && i === q.answer ? 'right' : ''}`}>{o}</button>
            ))}
            {picked !== null && (
              <div className={picked === q.answer ? 'success' : 'error'}>
                {picked === q.answer ? '✅ Correct! ' : '❌ Not quite. '}
                {explanationFor(lesson, q)}
              </div>
            )}
            {picked !== null && <button className="btn block" onClick={next}>{qi + 1 < lesson.questions.length ? 'Next question' : 'Finish lesson'}</button>}
          </>
        ) : (
          <div className="center">
            <div style={{ fontSize: 44 }}>🎉</div>
            <h2>Lesson complete!</h2>
            <p className="muted">You answered {finalResult?.correct ?? 0} of {finalResult?.total ?? lesson.questions.length} correctly.</p>
            <p style={{ fontSize: 34, fontWeight: 900, color: 'var(--accent)' }}>{finalResult?.score ?? 0} / 100</p>
            <p className="muted">{(finalResult?.score ?? 0) >= 70 ? 'Great understanding — well done!' : (finalResult?.score ?? 0) >= 40 ? 'Good effort — listen to the scene again and retake the questions to improve.' : 'Keep practising — listen to the scene again, then retake the questions.'}</p>
            <button className="btn block" onClick={() => onReport(finalResult?.score ?? 0)}>📄 View / Print Report</button>
            <button className="btn ghost block" style={{ marginTop: 8 }} onClick={onClose}>Back to lessons</button>
          </div>
        )}
        {dialogue && (
          <DialoguePlayer title={lesson.title} task="Listen to the whole scene as a two-voice dialogue." lines={lesson.script} first={first} sceneId={sceneId} onClose={() => setDialogue(false)} />
        )}
        <button className="btn ghost btn-sm no-print" style={{ marginTop: 12 }} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function LearnTab({ user, progress, refresh, onReport, lite3D, onOpenVocab }) {
  const [level, setLevel] = useState(progress?.placement?.level || 'A1');
  useEffect(() => { if (progress?.placement?.level) setLevel(progress.placement.level); }, [progress?.placement?.at]);
  const [skill, setSkill] = useState('Listening');
  const [lesson, setLesson] = useState(null);
  const [dialogue, setDialogue] = useState(null);
  const [letter, setLetter] = useState(PHONICS[0]);
  const letterAudio = useLessonAudio(skill);
  const hearLetter = (p) => { stopSpeak(); letterAudio.play(p.letter, audioUrl('phonics-audio', `letter-${p.letter}.mp3`)); };
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const lessons = lessonsFor(level, skill);
  const levelAvg = (lv) => levelCompletion(progress, lv).pct;
  async function saveLesson(result) {
    try {
      await api('/api/progress', { method: 'POST', body: JSON.stringify({ type: 'lesson', level, skill, score: result.score, detail: { lessonId: lesson.id, title: lesson.title, answers: result.answers, correct: result.correct, total: result.total } }) });
      refresh();
    } catch (e) { /* offline/storage error: score still shown locally */ }
  }
  function tryPhonics() {
    letterAudio.stop();
    const r = getRecognizer();
    if (!r) { setHeard('Voice recognition is not available here — say the word aloud and tap “I said it!” below.'); return; }
    setListening(true);
    r.onresult = (e) => {
      const t = e.results[0][0].transcript.toLowerCase();
      setHeard(t.includes(letter.word) ? `Excellent! I heard “${t}” — that includes “${letter.word}”. +10 XP!` : `I heard “${t}”. Try again — the word is “${letter.word}”.`);
      setListening(false);
    };
    r.onerror = () => { setListening(false); setHeard('I could not hear you — try again.'); };
    r.onend = () => setListening(false);
    r.start();
  }
  return (
    <div>
      <PlacementTest progress={progress} refresh={refresh} onLevel={(l) => l && setLevel(l)} />
      <h2 style={{ margin: '4px 0 10px' }}>Learn — pick your level</h2>
      <div className="level-grid">
        {LEVELS.map((lv) => {
          const comp = levelCompletion(progress, lv);
          return (
            <button key={lv} className={`level-card ${level === lv ? 'sel' : ''}`} onClick={() => setLevel(lv)}>
              <b>{lv}</b> <span className="lname">{LEVEL_INFO[lv].name}</span>
              <div className="muted" style={{ fontSize: 12.5 }}>{LEVEL_INFO[lv].desc}</div>
              <div className="bar"><i style={{ width: `${comp.pct}%` }} /></div>
              <div className="small">{comp.done}/{comp.total} lessons • {comp.pct}% complete • avg {comp.avg}%</div>
            </button>
          );
        })}
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3>{level} — {LEVEL_INFO[level].name}</h3>
        <button className="btn ghost btn-sm" style={{ marginBottom: 10 }} onClick={() => onOpenVocab && onOpenVocab(level)}>📖 Vocabulary for {level} — word groups with Arabic translation</button>
        <div className="skill-grid">
          {SKILLS.map((s) => (
            <button key={s} className={`skill-btn ${skill === s ? 'sel' : ''}`} onClick={() => setSkill(s)}>
              {s === 'Listening' ? '🎧' : s === 'Reading' ? '📖' : s === 'Pronunciation' ? '🗣️' : s === 'Grammar' ? '✏️' : s === 'Phonics' ? '🔤' : '🎭'} {s}
            </button>
          ))}
        </div>
        {skill === 'Phonics' ? (
          <div style={{ marginTop: 12 }}>
            <h3>Phonics A–Z — tap a letter</h3>
            <audio ref={letterAudio.audio} preload="none" />
            {letterAudio.error && <p className="error" role="alert">{letterAudio.error}</p>}
            <div className="phonics-grid">
              {PHONICS.map((p) => (
                <button key={p.letter} className={`phonics-btn ${letter.letter === p.letter ? 'sel' : ''}`} onClick={() => { setLetter(p); hearLetter(p); }}>{p.letter}</button>
              ))}
            </div>
            <div className="card" style={{ background: 'var(--tint)', marginTop: 12 }}>
              <h2 style={{ fontSize: 30 }}>{letter.letter} — {letter.word}</h2>
              <p className="muted">Sound: <b>{letter.sound}</b></p>
              <p>“{letter.sentence}”</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-sm" onClick={() => hearLetter(letter)}>{letterAudio.label(letter.letter, '🔊 Hear it')}</button>
                <button className="btn coral btn-sm" onClick={tryPhonics}>{listening ? '● Listening…' : '🎤 Say the word'}</button>
              </div>
              {heard && <p className="muted" style={{ marginTop: 8 }}>{heard}</p>}
            </div>
          </div>
        ) : skill === 'Real Life' ? (
          <div style={{ marginTop: 12 }}>
            <h3>Real Life — 4 situations + {CONVERSATIONS[level].length} conversations at {level}</h3>
            <p className="small">Conversation scenarios from the new lesson batches — tap ▶ Play dialogue to hear a real two-voice conversation, then act it out yourself.</p>
            {CONVERSATIONS[level].map((c) => (
              <div key={c.id} className="lesson-row">
                <div><b>{c.title}</b><div className="small">{c.lines.length} lines • Task: {c.task}</div></div>
                <button className="btn btn-sm" onClick={() => setDialogue({ title: c.title, task: c.task, lines: c.lines, sceneId: c.id })}>▶ Play dialogue</button>
              </div>
            ))}
            <h3 style={{ marginTop: 14 }}>Situations</h3>
            {SITUATIONS[level].map((s, i) => (
              <div key={i} className="lesson-row">
                <div><b>{s.title}</b><div className="small">Task: {s.task}</div></div>
                <button className="btn btn-sm" onClick={() => setDialogue({ title: s.title, task: s.task, lines: s.lines, sceneId: `situation-${level}-${i + 1}` })}>▶ Play dialogue</button>
              </div>
            ))}
            <p className="small">Open a Real Life lesson below to role-play both situations with Reham.</p>
          </div>
        ) : null}
        <div style={{ marginTop: 12 }}>
          {lessons.map((l) => {
            const key = `${level}:${skill}:${l.id}`;
            const sc = progress?.lessons?.[key];
            return (
              <div key={l.id} className="lesson-row">
                <div><b>{l.title}</b><div className="small">{l.skill} • {l.questions.length} questions</div></div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {sc !== undefined && <span className="score">{sc}/100</span>}
                  <button className="btn btn-sm" onClick={() => setLesson(l)}>▶ Play</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {lesson && (
        <LessonPlayer lesson={lesson} user={user} lite3D={lite3D} onDone={saveLesson} onClose={() => setLesson(null)}
          onReport={(score) => onReport({
            title: `Lesson Report — ${lesson.title}`,
            score,
            rows: [['Level', lesson.level], ['Skill', lesson.skill], ['Lesson', lesson.title], ['Score', `${score} / 100`]],
            strengths: score >= 70 ? ['Great understanding of the lesson.', 'Good listening and reading focus.'] : ['You finished the lesson — well done for practising.'],
            improvements: score >= 70 ? ['Try the next lesson to keep your streak going.'] : ['Listen to the scene again, then retake the questions.'],
            tips: [lesson.tip, 'Practise a little every day — 10 minutes beats one long session.'],
          })} />
      )}
      {dialogue && (
        <DialoguePlayer sceneId={dialogue.sceneId} title={dialogue.title} task={dialogue.task} lines={dialogue.lines} first={firstName(user)} onClose={() => setDialogue(null)} />
      )}
    </div>
  );
}

function HomeTab({ user, progress, goTab, lite3D, accent }) {
  const first = firstName(user);
  const totalLessons = LESSONS.length;
  const done = Object.keys(progress?.lessons || {}).length;
  const goal = weeklyGoal(progress);
  const [onboard, setOnboard] = useState(null);
  const [draft, setDraft] = useState(null);
  const draftType = INTERVIEW_TYPES.some(({ id }) => id === draft?.type) ? draft.type : 'teaching';
  const draftSubject = INTERVIEW_SUBJECTS.includes(draft?.subject) ? draft.subject : undefined;
  const draftLabel = interviewTitle(draftType, draftSubject);
  const pickAccent = !accent;
  useEffect(() => {
    try {
      if (window.localStorage.getItem('mufa-onboard') !== '1') setOnboard(0);
      const d = window.localStorage.getItem('mufa-interview-draft');
      if (d) setDraft(JSON.parse(d));
    } catch (e) {}
  }, []);
  const ONBOARD = [
    { t: 'Meet Reham', d: 'Reham is your English coach. She speaks, listens and gives you tips. Tap “Hear Reham” anywhere to hear her voice.' },
    { t: 'Pick your level', d: 'Start at A1 if English is new, or pick the level that feels right. You can change it any time in the Learn tab.' },
    { t: 'Try one 2-minute lesson', d: 'Open Learn, pick a lesson, listen to the scene and answer 3 quick questions. That is a whole lesson — well done!' },
  ];
  return (
    <div>
      {pickAccent && (
        <div className="card" style={{ borderColor: '#0f766e' }}>
          <h2>Choose your English</h2>
          <p className="muted">Choose the English variety for MUFA lessons and Reham. You can change it in the menu. Device voices depend on what is installed, and videos from other sites keep their own audio.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {VARIETIES.map((v) => (
              <button key={v.id} className="btn" style={{ flex: 1, minWidth: 140, padding: '14px 10px', fontSize: 16 }} onClick={() => { stopLessonAudio(); setVariety(v.id); }}>
                <span style={{ fontSize: 18, display: 'grid', placeItems: 'center', margin: '0 auto 6px', width: 44, height: 34, border: '1px solid currentColor', borderRadius: 8 }} aria-hidden="true">{v.icon}</span>{v.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {onboard !== null && !pickAccent && (
        <div className="card" style={{ borderColor: '#0f766e' }}>
          <h2>Welcome! Step {onboard + 1} of 3 — {ONBOARD[onboard].t}</h2>
          <p className="muted">{ONBOARD[onboard].d}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onboard < 2 ? <button className="btn btn-sm" onClick={() => setOnboard(onboard + 1)}>Next →</button> : <button className="btn btn-sm" onClick={() => { try { window.localStorage.setItem('mufa-onboard', '1'); } catch (e) {} setOnboard(null); goTab('learn'); }}>Try a lesson →</button>}
            <button className="btn ghost btn-sm" onClick={() => setOnboard(null)}>Skip tour</button>
            <button className="btn ghost btn-sm" onClick={() => { try { window.localStorage.setItem('mufa-onboard', '1'); } catch (e) {} setOnboard(null); }}>Do not show again</button>
          </div>
        </div>
      )}
      {draft && (
        <div className="card" style={{ borderColor: '#f59e0b' }}>
          <h2>🎓 Continue your interview</h2>
          <p className="muted">You stopped at question {(draft.qi || 0) + 1} of 11 — {draftLabel}. Your answers so far are saved.</p>
          <button className="btn block" onClick={() => goTab('interview')}>Continue where you stopped →</button>
        </div>
      )}
      {user.role === 'admin' && (
        <div className="card" style={{ borderColor: '#0f766e' }}>
          <h2>⭐ Admin dashboard</h2>
          <p className="muted">You are signed in as an admin. See all users, send announcements, and review group reports.</p>
          <a className="btn block" style={{ textDecoration: 'none', textAlign: 'center' }} href="/admin">Open admin dashboard →</a>
        </div>
      )}
      <div className="card">
        <h2>Your week, gently</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label={`Weekly goal: ${goal.done} of ${goal.target} lessons done`}>
            <circle cx="36" cy="36" r="30" fill="none" stroke="#e2e8f0" strokeWidth="8" />
            <circle cx="36" cy="36" r="30" fill="none" stroke="#0f766e" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(goal.done / goal.target) * 188.5} 188.5`} transform="rotate(-90 36 36)" />
            <text x="36" y="41" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0f766e">{goal.done}/{goal.target}</text>
          </svg>
          <p className="muted" style={{ margin: 0 }}>{goal.done >= goal.target ? 'Weekly goal done — lovely work! A little rest is fine too.' : `Weekly goal: ${goal.done} of ${goal.target} lessons. ${goal.remaining === 1 ? 'One more when you feel like it — no rush.' : 'A little each day is plenty.'}`}</p>
        </div>
      </div>
      <div className="card">
        <div className="avatar-wrap">
          <Mia3D size={84} lite={lite3D} />
          <div>
            <h2 style={{ margin: 0 }}>Hi {first}! 👋</h2>
            <p className="muted" style={{ margin: '4px 0' }}>Ready to practise today? Your streak is <b>{progress?.streak || 0} day{(progress?.streak || 0) === 1 ? '' : 's'}</b>.</p>
          </div>
        </div>
        <div className="stat-grid">
          <div className="stat"><b>{progress?.xp || 0}</b><span>XP</span></div>
          <div className="stat"><b>{progress?.streak || 0} 🔥</b><span>Day streak</span></div>
          <div className="stat"><b>{done}/{totalLessons}</b><span>Lessons</span></div>
        </div>
      </div>
      <div className="card">
        <h2>Your levels</h2>
        <p className="muted">All five levels, A1 to C1 — tap one to start learning.</p>
        <div className="level-grid">
          {LEVELS.map((lv) => {
            const comp = levelCompletion(progress, lv);
            return (
              <button key={lv} className="level-card" onClick={() => goTab('learn')}>
                <b>{lv}</b> <span className="lname">{LEVEL_INFO[lv].name}</span>
                <div className="bar"><i style={{ width: `${comp.pct}%` }} /></div>
                <div className="small">{comp.done}/{comp.total} lessons · avg {comp.avg}%</div>
              </button>
            );
          })}
          <button className="level-card ielts-level-card" aria-label="Open IELTS Preparation →" onClick={() => goTab('ielts')}>
            <span className="lname">IELTS Preparation</span>
            <div className="small">Four skills + Academic mock</div>
            <span aria-hidden="true">Open →</span>
          </button>
        </div>
      </div>
      <div className="card" style={{ borderColor: '#f59e0b' }}>
        <h2>🎓 Interview Practice</h2>
        <p className="muted">Teacher interview at an international school — with Reham, the HR interviewer. Pick a subject, answer 11 questions by voice or typing, get scores and a printable report.</p>
        <button className="btn coral block" onClick={() => goTab('interview')}>Start your interview →</button>
      </div>
      <div className="card">
        <h2>Today with Reham</h2>
        <p className="muted">Ready when you are, {first} — one question, one stage, one chat.</p>
        <p className="muted">• Answer one Coach question (Coach tab)<br />• Finish one Transcript Match stage<br />• Join a Live Talk conversation (Live tab)</p>
        <button className="btn block" onClick={() => goTab('coach')}>Talk to Reham →</button>
      </div>
    </div>
  );
}

function CoachTab({ user, progress, refresh, onReport, lite3D }) {
  const first = firstName(user);
  const [level, setLevel] = useState('B1');
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answerVia, setAnswerVia] = useState('typed');
  const [answerConf, setAnswerConf] = useState(null);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState(null);
  const [coachErr, setCoachErr] = useState('');
  const [stage, setStage] = useState(1);
  const [stageHeard, setStageHeard] = useState('');
  const [stageScore, setStageScore] = useState(null);
  const q = COACH_QUESTIONS[level][qi];
  const st = PRON_STAGES[stage - 1];
  const best = progress?.pronStages || {};
  const coachAudio = useLessonAudio('coach');
  const playCoach = (item, name) => { stopSpeak(); coachAudio.play(item, audioUrl('coach-audio', `${name}.mp3`)); };
  function record(setText) {
    coachAudio.stop();
    const r = getRecognizer();
    if (!r) { setCoachErr('Voice recognition is not available in this browser. Type your answer instead.'); return; }
    setListening(true);
    r.onresult = (e) => { setText(e.results[0][0].transcript); setAnswerVia('voice'); setAnswerConf(typeof e.results[0][0].confidence === 'number' ? e.results[0][0].confidence : null); setListening(false); };
    r.onerror = () => { setListening(false); };
    r.onend = () => setListening(false);
    r.start();
  }
  async function assess() {
    if (!answer.trim()) { setCoachErr('Type or say your answer first.'); return; }
    setCoachErr('');
    const text = answer.trim().slice(0, 500);
    const a = assessAnswer(text, q.q, q.model, answerVia, answerConf);
    setResult(a);
    try {
      await api('/api/progress', { method: 'POST', body: JSON.stringify({ type: 'coach', level, skill: 'Speaking', score: a.overall, detail: { question: q.q, model: q.model, answer: text, via: answerVia, confidence: answerConf, cefr: a.cefr } }) });
      refresh();
    } catch (e) {}
  }
  function tryStage() {
    coachAudio.stop();
    const r = getRecognizer();
    if (!r) { setStageHeard('Voice recognition is unavailable. Listen to the example and repeat it out loud to practise without a score.'); return; }
    setListening(true);
    r.onresult = async (e) => {
      const transcript = e.results[0][0].transcript;
      const confidence = e.results[0][0].confidence;
      if (!transcript?.trim() || (confidence > 0 && confidence < 0.35)) {
        setStageScore(null); setListening(false);
        setStageHeard(transcript?.trim() ? `Recognized words: “${transcript}”. Could not assess. Try again.` : 'Could not assess. Try again.');
        return;
      }
      setStageHeard(`Recognized words: “${transcript}”`);
      setListening(false);
      try {
        const d = await api('/api/progress', { method: 'POST', body: JSON.stringify({ type: 'pron', level, skill: 'Pronunciation', score: 0, detail: { stage, transcript } }) });
        setStageScore(d.score);
        refresh();
      } catch (e2) {
        setStageScore(null);
        setStageHeard(`I heard: “${transcript}” — ${humanError(e2.message)}`);
      }
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.start();
  }
  return (
    <div>
      <div className="card">
        <div className="avatar-wrap">
          <Mia3D size={76} lite={lite3D} expression={result ? (result.overall >= 90 ? 'celebrate' : result.overall >= 70 ? 'correct' : result.overall < 40 ? 'wrong' : 'smile') : 'smile'} />
          <div><h2 style={{ margin: 0 }}>Coach Reham</h2><p className="muted" style={{ margin: '4px 0' }}>Answer my questions by voice or typing, {first}. I give rough feedback on the text you enter or the words your browser recognizes. I do not measure pronunciation or speaking fluency.</p></div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          {LEVELS.map((lv) => (<button key={lv} className={`btn btn-sm ${level === lv ? '' : 'ghost'}`} onClick={() => { coachAudio.stop(); setLevel(lv); setQi(0); setResult(null); setAnswer(''); }}>{lv}</button>))}
        </div>
        <h3 style={{ marginTop: 14 }}>Question {qi + 1} of 5 in this session — {level} (25-question bank)</h3>
        <p style={{ fontSize: 16, fontWeight: 700 }}>{q.q}</p>
        <audio ref={coachAudio.audio} preload="none" />
        <button className="btn soft btn-sm" onClick={() => playCoach('question', `${level}-${qi + 1}-question`)}>{coachAudio.label('question', '🔊 Hear the question')}</button>
        {coachAudio.error && <p className="error" role="alert">{coachAudio.error}</p>}
        <textarea className="textarea" rows={3} value={answer} onChange={(e) => { setAnswer(e.target.value); setAnswerVia('typed'); setAnswerConf(null); }} placeholder="Type your answer here, or tap the microphone…" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn coral" onClick={() => record(setAnswer)}>{listening ? '● Listening…' : '🎤 Answer by voice'}</button>
          <button className="btn" onClick={assess}>Get Reham&apos;s assessment</button>
        </div>
        {coachErr && <div className="error">{coachErr}</div>}
        {result && (
          <div style={{ marginTop: 14 }}>
            <h3>Reham&apos;s assessment for {first} — {result.overall}/100 • Estimated level: {result.cefr} (rough text-based estimate)</h3>
            {result.gibberish && <div className="error">That answer did not read as English, so it scored near 0. Try 2–3 real sentences about the question.</div>}
            <p className="small">Pronunciation and spoken fluency: not assessed.{result.mode === 'voice' && <> Recognized words: “{answer.trim().slice(0, 500)}”</>}</p>
            <p className="small">Text-based estimates: grammar uses sentence and connector patterns; vocabulary uses recognized words. These are practice hints, not teacher grades.</p>
            {[['Grammar patterns', result.grammar], ['Vocabulary', result.vocabulary]].filter(([, v]) => v !== null && v !== undefined).map(([lbl, v]) => (
              <div key={lbl} className="meter-row"><span className="lbl">{lbl}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
            ))}
            <p className="muted"><b>Model answer:</b> “{q.model}”</p>
            <button className="btn soft btn-sm" onClick={() => playCoach('model', `${level}-${qi + 1}-model`)}>{coachAudio.label('model', '🔊 Hear the model answer')}</button>
            <ul>{result.tips.map((t, i) => <li key={i} className="small">{t}</li>)}</ul>
            <details className="small"><summary>Prompt guide</summary>{q.tip}</details>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => onReport({ title: 'Reham Coach Assessment', score: result.overall, rows: [['Level', level], ['Question', q.q], ['Your answer', answer.slice(0, 200)], ['Overall', `${result.overall} / 100`], ['Estimated CEFR', `${result.cefr}$ (rough text-based estimate)`], ['Pronunciation and spoken fluency', 'Not assessed'], ['Grammar', result.grammar], ['Vocabulary', result.vocabulary]], strengths: result.overall >= 70 ? ['You answered in full sentences.'] : ['You tried the question — that is how speaking improves.'], improvements: result.tips.slice(0, 2), tips: result.tips })}>📄 Print report</button>
              <button className="btn ghost btn-sm" onClick={() => { coachAudio.stop(); setQi((qi + 1) % 5); setResult(null); setAnswer(''); setAnswerVia('typed'); setAnswerConf(null); setCoachErr(''); }}>Next question →</button>
            </div>
          </div>
        )}
      </div>
      <div className="card">
        <h2>🗣️ Transcript Match — 5 stages</h2>
        <p className="muted">Match 70% of the target words to unlock the next stage. This compares text, not pronunciation.</p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {PRON_STAGES.map((s) => {
            const unlocked = s.stage === 1 || (best[String(s.stage - 1)] || 0) >= 70;
            return (
              <button key={s.stage} disabled={!unlocked} className={`btn btn-sm ${stage === s.stage ? '' : 'ghost'}`} onClick={() => { coachAudio.stop(); setStage(s.stage); setStageScore(null); setStageHeard(''); }}>
                Stage {s.stage} {best[String(s.stage)] ? `• ${best[String(s.stage)]}` : unlocked ? '' : '🔒'}
              </button>
            );
          })}
        </div>
        <h3 style={{ marginTop: 12 }}>Stage {st.stage}: {st.title}</h3>
        <p className="muted">Focus: {st.focus}</p>
        <p style={{ fontSize: 16, fontWeight: 600 }}>“{st.text}”</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-sm" onClick={() => playCoach('stage', `stage-${st.stage}`)}>{coachAudio.label('stage', '🔊 Hear the example')}</button>
          <button className="btn coral btn-sm" onClick={tryStage}>{listening ? '● Listening…' : '🎤 Check transcript match'}</button>
        </div>
        {stageHeard && <p className="muted" style={{ marginTop: 8 }}>{stageHeard}</p>}
        {stageScore !== null && (
          <div style={{ marginTop: 10 }}>
            <p style={{ fontSize: 22, fontWeight: 900, color: stageScore >= 70 ? '#0f766e' : '#e11d48' }}>{stageScore} / 100 — {stageScore >= 70 ? '🎉 Stage passed! Next stage unlocked.' : 'Keep practising — listen again and try once more.'}</p>
            <p className="small">💡 {st.tip}</p>
            <button className="btn btn-sm" onClick={() => onReport({ title: `Transcript Match — Stage ${st.stage}`, score: stageScore, rows: [['Stage', `${st.stage} — ${st.title}`], ['Score', `${stageScore} / 100`], ['Best score', `${best[String(stage)] || stageScore} / 100`], ['Result', stageScore >= 70 ? 'Passed' : 'Keep practising']], strengths: stageScore >= 70 ? ['The browser recognized most of the target words.'] : ['You practised out loud — that is how pronunciation improves.'], improvements: stageScore >= 70 ? ['Try the next stage.'] : ['Listen to Reham, then repeat slowly.'], tips: [st.tip] })}>📄 Print report</button>
          </div>
        )}
      </div>
    </div>
  );
}

// Reham's tile in the 2D call layout: her photo with a soft pulse ring
// while she is speaking, instead of the old 👩‍🏫 emoji.
function RehamHostTile() {
  const rehamSpeaking = useIsSpeaking();
  return (
    <div className="tile on"><span className="dot live" /><img src="/avatars/brand128.png" alt="Reham, your English coach" className={`tag-avatar${rehamSpeaking ? ' speaking' : ''}`} />Reham — host{rehamSpeaking ? ' (speaking…)' : ''}</div>
  );
}

// Face-to-face stage bound to Reham's live voice signal: she shows
// "explaining" while she speaks and "listening" otherwise.
function FaceCallWithSignal({ listening, lite }) {
  const rehamSpeaking = useIsSpeaking();
  return <FaceCall speaking={rehamSpeaking} listening={listening} lite={lite} />;
}

function LiveTab({ user, groups, refresh, onReport, lite3D, onToggleLite }) {
  const first = firstName(user);
  const [talk, setTalk] = useState(null);
  const [lineIdx, setLineIdx] = useState(0);
  const [heard, setHeard] = useState('');
  const [talkText, setTalkText] = useState('');
  const [answeredLines, setAnsweredLines] = useState([]);
  const [listening, setListening] = useState(false);
  const [talkDone, setTalkDone] = useState(false);
  const [talkResult, setTalkResult] = useState(null);
  const [lineFeedback, setLineFeedback] = useState(null);
  const [talkErr, setTalkErr] = useState('');
  const [groupId, setGroupId] = useState('');
  const [topic, setTopic] = useState(LIVE_TOPICS[0]);
  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [handsFree, setHandsFree] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [turn, setTurn] = useState(0);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [meters, setMeters] = useState(null);
  const [callResult, setCallResult] = useState(null);
  const [callPosted, setCallPosted] = useState(false);
  const [callNote, setCallNote] = useState('');
  const [voiceMuted, setVoiceMuted] = useState(false);
  useEffect(() => { setVoiceMuted(isMuted()); }, []);
  const prevReplyRef = useRef('');
  const callRecRef = useRef(null);
  const callReplyTimer = useRef(null);
  const callWatchTimer = useRef(null);
  const faceTurnRef = useRef({ active: false, allowed: false, mic: true, auto: false, prompt: false, promptId: 0 });
  const promptTimerRef = useRef(null);
  function closeFaceTurn() {
    const turnState = faceTurnRef.current;
    turnState.active = false; turnState.auto = false;
    turnState.prompt = false; turnState.promptId++;
    clearTimeout(promptTimerRef.current);
  }
  function pauseHandsFree() {
    faceTurnRef.current.auto = false;
    setHandsFree(false);
  }
  function invalidateFacePrompt() {
    const state = faceTurnRef.current;
    state.prompt = false; state.promptId++;
    clearTimeout(promptTimerRef.current);
  }
  function speakFacePrompt(text) {
    const state = faceTurnRef.current;
    invalidateFacePrompt();
    const token = state.promptId;
    if (isMuted()) { pauseHandsFree(); setCallNote('Tap SPEAK to reply.'); return; }
    stopCallMic(); setSpeaking(false);
    state.prompt = true;
    function complete(played) {
      if (!state.active || state.promptId !== token || !state.prompt) return;
      invalidateFacePrompt();
      if (played && state.auto && state.mic) speakInCall(true);
      else if (state.auto && state.mic) {
        pauseHandsFree();
        setCallNote('Reham’s audio did not finish normally. Tap SPEAK to reply.');
      }
    }
    promptTimerRef.current = setTimeout(() => {
      if (!state.active || state.promptId !== token) return;
      stopSpeak(); complete(false);
    }, Math.max(9000, 4000 + text.trim().split(/\s+/).length * 850));
    try { sayReham(text, complete); } catch { complete(false); }
  }
  function toggleHandsFree() {
    const state = faceTurnRef.current;
    if (!state.active || !state.allowed || !state.mic || isMuted()) return;
    if (state.auto) {
      pauseHandsFree(); stopCallMic(); setSpeaking(false);
      setCallNote('Hands-free paused. Tap SPEAK to reply.');
      return;
    }
    state.auto = true; setHandsFree(true);
    if (state.prompt) setCallNote('Hands-free is on. Wait for Listening after Reham finishes.');
    else speakInCall(false);
  }
  function toggleCallMic() {
    const state = faceTurnRef.current;
    state.mic = !state.mic; setMicOn(state.mic);
    if (!state.mic) {
      pauseHandsFree(); stopCallMic(); setSpeaking(false); setCallNote('Microphone off.');
    } else setCallNote('');
  }
  function joinCall(automatic) {
    const state = faceTurnRef.current;
    closeFaceTurn(); setHandsFree(false);
    state.active = true; state.allowed = !group; state.mic = automatic || micOn;
    state.auto = !!(automatic && !group);
    setHandsFree(state.auto); setMicOn(state.mic);
    setInCall(true); setMeters(null); setCallPosted(false); setCallNote(''); setCallResult(null);
    unlockSpeech();
    setChat([{ who: 'Reham', text: `Welcome, ${first}, to the Live Call! Our topic is: "${topic}". I will host — take turns, speak clearly, and have fun!` }]);
    if (group) sayReham(`Welcome, ${first}! Our topic is ${topic}. Take turns, speak clearly, and have fun!`);
    else speakFacePrompt("Hi, I'm Reham, your English coach. It's so nice to see you. What would you like to talk about today?");
  }

  function stopCallMic() {
    clearTimeout(callWatchTimer.current);
    const r = callRecRef.current;
    callRecRef.current = null;
    if (!r) return;
    r.onstart = r.onresult = r.onerror = r.onend = null;
    try { r.abort(); } catch {}
  }
  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden || !faceTurnRef.current.active) return;
      invalidateFacePrompt(); pauseHandsFree(); stopCallMic(); stopSpeak();
      clearTimeout(callReplyTimer.current); setSpeaking(false);
      setCallNote('Microphone paused. Tap SPEAK to reply.');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      closeFaceTurn(); clearTimeout(callReplyTimer.current); stopCallMic();
    };
  }, []);
  function queueCallReply(text) {
    clearTimeout(callReplyTimer.current);
    callReplyTimer.current = setTimeout(() => miaReply(text), 600);
  }

  const [realActive, setRealActive] = useState(null);
  const [realJoinCode, setRealJoinCode] = useState('');
  const [realJoinName, setRealJoinName] = useState(user.name || '');
  const [realJoinCoach, setRealJoinCoach] = useState(false);
  const line = talk ? talk.lines[lineIdx] : null;
  const youLines = talk ? talk.lines.filter((l) => l.who === 'You').length : 0;

  function recordLine(setText) {
    const r = getRecognizer();
    if (!r) { setTalkErr('Voice recognition is not available. Type your line instead.'); return; }
    setListening(true);
    r.onresult = (e) => { setText(e.results[0][0].transcript); setLineFeedback(null); setListening(false); };
    r.onerror = () => { setListening(false); };
    r.onend = () => setListening(false);
    r.start();
  }
  function applyAssessment(a, wasVoice) {
    setMeters((m) => {
      const base = m || { grammar: 0, vocabulary: 0, fluency: 0, participation: 0 };
      const n = (base._n || 0) + 1;
      const avg = (old, val) => Math.round(((old || 0) * (n - 1) + val) / n);
      const next = {
        ...base,
        grammar: avg(base.grammar, a.grammar),
        vocabulary: avg(base.vocabulary, a.vocabulary),
        fluency: avg(base.fluency, a.fluency),
        participation: Math.min(100, (base.participation || 0) + 12),
        _n: n,
      };
      next._modalities = [...new Set([...(base._modalities || []), wasVoice ? 'voice' : 'typed'])];
      if (wasVoice && typeof a.pronunciation === 'number') next.pronunciation = avg(base.pronunciation, a.pronunciation);
      return next;
    });
  }
  function miaReply(text) {
    const reply = miaReplyFor(text, prevReplyRef.current, first);
    prevReplyRef.current = reply;
    setChat((c) => [...c, { who: 'Reham', text: reply }]);
    if (faceTurnRef.current.allowed) speakFacePrompt(reply);
    else sayReham(reply);
  }
  function sendChatLine() {
    unlockSpeech();
    if (!chatText.trim()) return;
    stopCallMic(); setSpeaking(false);
    const filtered = cleanText(chatText);
    if (filtered.flagged) setCallNote('Some words were replaced with *** to keep the chat kind and safe. Personal details (phone, email, links) are never shared here.');
    const text = filtered.text;
    setChat((c) => [...c, { who: 'You', text }]);
    setChatText('');
    const a = assessAnswer(text, topic, '', 'typed');
    if (!a.gibberish) applyAssessment(a, false);
    queueCallReply(text);
  }
  function speakInCall(automatic = false) {
    const state = faceTurnRef.current;
    if (!state.active || !state.mic || callRecRef.current || (automatic && (!state.auto || state.prompt || document.hidden))) return;
    if (!automatic) invalidateFacePrompt();
    clearTimeout(callReplyTimer.current);
    stopSpeak(); stopLessonAudio();
    const r = getRecognizer();
    if (!r) { pauseHandsFree(); setCallNote('Voice recognition is unavailable here. You can type in the call chat.'); return; }
    callRecRef.current = r;
    setSpeaking(true);
    setCallNote('Opening the microphone…');
    let gotAnswer = false;
    r.onstart = () => {
      if (callRecRef.current !== r) return;
      clearTimeout(callWatchTimer.current);
      setCallNote('Your turn: listening now.');
      callWatchTimer.current = setTimeout(() => finish('Listening ended. Tap SPEAK to retry, or type in the chat.'), 45000);
    };
    r.onresult = (e) => {
      if (callRecRef.current !== r || gotAnswer) return;
      const result = e.results[e.resultIndex ?? 0];
      const t = result?.[0]?.transcript?.trim();
      if (!t || result.isFinal === false) return;
      gotAnswer = true;
      const conf = typeof result[0].confidence === 'number' ? result[0].confidence : null;
      setChat((c) => [...c, { who: 'You (spoken)', text: t }]);
      const a = assessAnswer(t, topic, '', 'voice', conf);
      if (!a.gibberish) applyAssessment(a, true);
      setCallNote('');
      heardText = t;
      try { r.stop(); } catch { finish(''); }
    };
    const finish = (message) => {
      if (callRecRef.current !== r) return;
      stopCallMic(); setSpeaking(false);
      if (message && !gotAnswer) {
        pauseHandsFree();
        setCallNote(automatic ? 'Hands-free paused. ' + message + (message.includes('SPEAK') ? '' : ' Tap SPEAK to retry.') : message);
      }
      if (gotAnswer) queueCallReply(heardText);
    };
    let heardText = '';
    r.onerror = (e) => finish(speechInputMessage(e.error));
    r.onend = () => finish('No answer came through. Tap SPEAK to retry, or type in the chat.');
    callWatchTimer.current = setTimeout(() => finish('The microphone did not open. Tap SPEAK to retry, or type in the chat.'), 8000);
    try { r.start(); } catch { finish('The browser could not start listening. Tap SPEAK to retry, or type in the chat.'); }
  }
  async function finishTalk(answeredOverride) {
    const attempts = answeredOverride || answeredLines;
    const answered = attempts.length;
    const score = youLines ? Math.round((answered / youLines) * 100) : 0;
    setTalkResult({ score, answered, total: youLines });
    setTalkDone(true);
    try {
      await api('/api/progress', { method: 'POST', body: JSON.stringify({ type: 'live', level: null, skill: 'Speaking', score, detail: { topic: talk.title, answered, total: youLines, modalities: attempts.map(a => a.via) } }) });
      refresh();
    } catch (e) {}
  }
  async function endCall() {
    closeFaceTurn(); setHandsFree(false);
    clearTimeout(callReplyTimer.current); stopCallMic(); stopSpeak();
    if (!meters) {
      setInCall(false); setSpeaking(false);
      setCallResult({ noData: true, topic, at: new Date().toISOString() });
      return;
    }
    const entries = Object.entries(meters).filter(([k, v]) => k !== '_n' && typeof v === 'number');
    const scores = Object.fromEntries(entries);
    const overall = Math.round(entries.reduce((a, [, v]) => a + v, 0) / Math.max(1, entries.length));
    const feedback = overall >= 70 ? 'Wonderful speaking! You kept the conversation going and used good vocabulary. Keep it up!' : 'Good effort! You took part and tried new words. Practise the topic prompts again and speak a little more next time.';
    setInCall(false); setSpeaking(false);
    try {
      const d = await api('/api/live/end', { method: 'POST', body: JSON.stringify({ groupId: groupId || null, topic, scores, feedback, modalities: meters._modalities }) });
      setCallResult({ ...d.session, feedback });
      setCallPosted(!!d.posted);
      refresh();
    } catch (e) {
      setCallResult({ topic, groupId, scores, overall, feedback, at: new Date().toISOString() });
      setCallPosted(false);
    }
  }
  const group = groups.find((g) => g.id === groupId);
  const callTiles = (
    <div>
      <div className="tile on"><span className={`dot ${speaking ? 'live' : ''}`} />🎙️ You {speaking ? '(speaking…)' : ''}</div>
      <RehamHostTile />
      {(group?.members || []).slice(0, 3).map((m, i) => <div key={i} className="tile"><span className="dot" />👤 Member {i + 1}</div>)}
    </div>
  );
  return (
    <div>
      {realActive ? (
        <RealCallRoom code={realActive.code} name={realActive.name} isHost={realActive.isHost} video={realActive.video} coach={realActive.coach} onLeave={() => setRealActive(null)} />
      ) : (
        <>
          <CreateRoomCard userName={user.name} />
          <div className="card">
            <h2>Join a friend&apos;s room</h2>
            <p className="muted">Ask your friend for their 6-letter room code.</p>
            <label>Room code</label>
            <input className="input" value={realJoinCode} onChange={(e) => setRealJoinCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, ''))} placeholder="e.g. K7M2QX" maxLength={6} />
            <label>Your name</label>
            <input className="input" value={realJoinName} onChange={(e) => setRealJoinName(e.target.value)} placeholder="Your name" />
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}><input type="checkbox" checked={realJoinCoach} onChange={(e) => setRealJoinCoach(e.target.checked)} /> Room includes AI coach (Reham) — tick only if the host switched her on</label>
            <button className="btn block" disabled={realJoinCode.length !== 6} onClick={() => setRealActive({ code: realJoinCode, name: realJoinName || 'Student', isHost: false, video: true, coach: realJoinCoach })}>Request to join →</button>
          </div>
        </>
      )}
      <div className="card">
        <h2>🎙️ Live Talk — real-time voice conversations</h2>
        <p className="muted">Practise a full conversation, line by line, with per-line coaching. Speak or type each of your lines.</p>
        <div className="skill-grid">
          {LIVE_TALKS.map((t) => (
            <button key={t.id} className="skill-btn" onClick={() => { setTalk(t); setLineIdx(0); setTalkDone(false); setHeard(''); setTalkText(''); setAnsweredLines([]); setTalkResult(null); setLineFeedback(null); setTalkErr(''); }}>🎙️ {t.title}<div className="small">{t.place}</div></button>
          ))}
        </div>
        {talk && !talkDone && line && (
          <div style={{ marginTop: 12 }}>
            <h3>{talk.title} — line {lineIdx + 1} of {talk.lines.length}</h3>
            <div className="script">
              <div className={`bubble ${line.who === 'You' ? 'me' : 'them'}`}><span className="who">{displaySpeaker(line.who, first)}</span>{line.text}</div>
            </div>
            {line.hint && <p className="small">💡 Coach: {line.hint}</p>}
            {line.who === 'You' && (
              <>
                <label>Type your line</label>
                <input className="input" value={talkText} onChange={(e) => { setTalkText(e.target.value); setLineFeedback(null); }} placeholder="Type your line here, or tap the microphone…" />
              </>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn soft btn-sm" onClick={() => speak(line.text)}>🔊 Listen</button>
              {line.who === 'You' && <button className="btn coral btn-sm" onClick={() => recordLine(setHeard)}>{listening ? '● Listening…' : '🎤 Say your line'}</button>}
              <button className="btn btn-sm" onClick={() => {
                if (line.who === 'You') {
                  const said = (talkText.trim() || heard.trim());
                  if (!said) { setTalkErr('Type or say your line first — Next stays locked until you practise this line.'); return; }
                  setTalkErr('');
                  if (!lineFeedback || lineFeedback.idx !== lineIdx) {
                    const a = assessScriptedTurn(said, line.text);
                    setLineFeedback({ idx: lineIdx, score: a.score, tip: a.tip, said, via: talkText.trim() ? 'typed' : 'voice' });
                    return;
                  }
                }
                const nextAnswered = line.who === 'You' && !answeredLines.some(a => a.idx === lineIdx) ? [...answeredLines, lineFeedback] : answeredLines;
                setAnsweredLines(nextAnswered);
                setLineFeedback(null);
                if (lineIdx + 1 < talk.lines.length) { setLineIdx(lineIdx + 1); setHeard(''); setTalkText(''); } else finishTalk(nextAnswered);
              }}>{line.who === 'You' && lineFeedback && lineFeedback.idx === lineIdx ? 'Continue →' : lineIdx + 1 < talk.lines.length ? 'Next line →' : 'Finish conversation'}</button>
            </div>
            {talkErr && <div className="error">{talkErr}</div>}
            {lineFeedback && lineFeedback.idx === lineIdx && (
              <div className={lineFeedback.score >= 70 ? 'success' : 'notice'} style={{ marginTop: 10 }}>
                💬 <b>Reham&apos;s feedback for {first} on your line{lineFeedback.score === null ? '' : ` (${lineFeedback.score}/100 model-line match)`}:</b> {lineFeedback.tip}
                <div className="small" style={{ marginTop: 4 }}>You said: “{lineFeedback.said}” — target line: “{line.text}”</div>
              </div>
            )}
            {line.who === 'You' && !talkText.trim() && !heard.trim() && <p className="small">Type or say your line first — Next stays locked until you practise this line.</p>}
            {heard && <p className="muted" style={{ marginTop: 8 }}>You said: “{heard}”</p>}
          </div>
        )}
        {talk && talkDone && talkResult && (
          <div className="success" style={{ marginTop: 12 }}>
            🎉 Conversation complete — “{talk.title}”. You practised {talkResult.answered} of {talkResult.total} of your lines ({talkResult.score}/100, +{talkResult.answered * 10} XP). Try another conversation!
            <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => onReport({ title: `Live Talk Report — ${talk.title}`, score: talkResult.score, rows: [['Conversation', talk.title], ['Place', talk.place], ['Lines practised', `${talkResult.answered} of ${talkResult.total}`], ['Score', `${talkResult.score} / 100`]], strengths: talkResult.score >= 70 ? ['You completed the whole conversation.', 'You used polite, natural phrases.'] : ['You practised real conversation lines.'], improvements: ['Try the same conversation again, faster and with your own words.'], tips: ['Real conversations are the best practice — do one every day.'] })}>📄 Print report</button></div>
          </div>
        )}
      </div>

      <div className="card">
        <h2>📞 Live Call Room</h2>
        <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '-4px 0 6px' }}>
          <button className="btn ghost btn-sm" onClick={onToggleLite} title="Switch between the 3D meeting room and the simple 2D layout">{lite3D ? '✨ Use 3D room' : '🪶 Reduce 3D / Lite mode'}</button>
        </div>
        {lite3D && <p className="small">Lite mode is on — the simple 2D layout is used instead of 3D, for slower phones and smaller batteries.</p>}
        <div className="notice"><b>Live practice with Reham.</b> Reham hosts this call, gives you topics and live feedback on your speaking. For a real call with friends, use the Real Call Room above (2–4 people, invite code).</div>
        {!inCall && !callResult && (
          <>
            <label>Pick a group</label>
            <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">Just me + Reham (no group)</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.level})</option>)}
            </select>
            <label>Pick a topic</label>
            <select className="select" value={topic} onChange={(e) => setTopic(e.target.value)}>
              {LIVE_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {group ? (
              <button className="btn coral block" onClick={() => joinCall(false)}>📞 Join the call with Reham</button>
            ) : (
              <>
                <button className="btn coral block" onClick={() => joinCall(true)}>📞 Join hands-free with Reham</button>
                <p className="small">Joining hands-free enables the microphone after Reham finishes speaking. Your browser may ask you to allow it. You can pause hands-free at any time.</p>
                <button className="btn ghost btn-sm" onClick={() => joinCall(false)}>Join with manual SPEAK instead</button>
              </>
            )}
          </>
        )}
        {inCall && (
          <div>
            <p className="muted">Topic: <b>{topic}</b>{group ? ` • Group: ${group.name}` : ''}</p>
            {group ? (
              lite3D ? callTiles : (
                <MeetingRoom3D
                  members={(group?.members || []).slice(0, 3).map((m, i) => `Member ${i + 1}`)}
                  activeSpeaker={speaking ? 'you' : 'mia'}
                  topic={topic}
                  lite={lite3D}
                  fallback={callTiles}
                />
              )
            ) : (
              <FaceCallWithSignal listening={callNote === 'Your turn: listening now.'} lite={lite3D} />
            )}
            <div className="center" style={{ margin: '16px 0' }}>
              <button className={`speak-btn ${speaking ? 'on' : ''}`} disabled={!micOn || speaking} onClick={() => speakInCall(false)}>
                {speaking ? (callNote === 'Your turn: listening now.' ? '● LISTENING' : '● OPENING') : 'SPEAK'}
              </button>
              <p className="small">{handsFree ? 'Talk when Listening appears. Reham opens the mic after she finishes.' : 'Tap SPEAK and talk. Reham listens and assesses what she hears.'} Turn {turn + 1}: {['Introduce yourself in 30 seconds.', 'Say one thing you love about the topic.', 'Ask someone a question about the topic.', 'Give your opinion — agree or disagree, with a reason.'][turn % 4]}</p>
              <button className="btn soft btn-sm" onClick={() => setTurn((t) => t + 1)}>Next turn →</button>{' '}
              <button className="btn ghost btn-sm" onClick={toggleCallMic}>{micOn ? '🎤 Mic on' : '🔇 Mic off'}</button>{' '}<button className="btn ghost btn-sm" onClick={() => { unlockSpeech(); const next = !isMuted(); if (next) { invalidateFacePrompt(); pauseHandsFree(); setCallNote('Reham’s voice is off. Tap SPEAK to reply.'); } setMuted(next); setVoiceMuted(next); }}>{voiceMuted ? '🔇 Reham voice off' : '🔊 Reham voice on'}</button>
            </div>
            {!group && <div className="center" style={{ marginBottom: 12 }}>
              <button className="btn soft btn-sm" type="button" aria-pressed={handsFree} disabled={!micOn || voiceMuted} onClick={toggleHandsFree}>
                {handsFree ? 'Turn hands-free off' : 'Turn hands-free on'}
              </button>
              <p className="small">Hands-free opens the microphone after Reham finishes each prompt in this call. You can turn it off and use SPEAK instead.</p>
            </div>}
            {callNote && <div className="notice" role="status">{callNote}</div>}
            <h3>Live feedback — background monitoring</h3>
            {!meters ? (
              <p className="muted">No scores yet — speak into the microphone or type in the chat below, and Reham&apos;s monitoring will appear here once she has heard real English from you.</p>
            ) : (
              Object.entries(meters).filter(([k, v]) => k !== '_n' && typeof v === 'number').map(([k, v]) => (
                <div key={k} className="meter-row"><span className="lbl" style={{ textTransform: 'capitalize' }}>{k}</span><div className="meter live"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
              ))
            )}
            <h3>Call chat (typing fallback)</h3>
            <div className="chat-box">
              {chat.map((c, i) => <div key={i} className="chat-msg"><b>{c.who}:</b> {c.text}</div>)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="input" style={{ margin: 0 }} value={chatText} onChange={(e) => setChatText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') sendChatLine(); }} placeholder="Type in the call chat… Reham will reply." />
              <button className="btn" onClick={sendChatLine}>Send</button>
            </div>
            <button className="btn danger block" style={{ marginTop: 12 }} onClick={endCall}>End Call — get my feedback</button>
          </div>
        )}
        {callResult && callResult.noData && (
          <div style={{ marginTop: 12 }}>
            <h3>Your Live Call feedback</h3>
            <p className="muted">Topic: {callResult.topic} • {new Date(callResult.at).toLocaleString()}</p>
            <div className="notice">No speech or text was recorded in this call, so there is no score to give yet. Join again, tap SPEAK and talk, or type in the chat — Reham will assess what she hears and reads.</div>
            <button className="btn ghost btn-sm" onClick={() => setCallResult(null)}>Start another call</button>
          </div>
        )}
        {callResult && !callResult.noData && (
          <div style={{ marginTop: 12 }}>
            <h3>Your Live Call feedback</h3>
            <p className="muted">Topic: {callResult.topic} • {new Date(callResult.at).toLocaleString()}</p>
            {Object.entries(callResult.scores).filter(([, v]) => typeof v === 'number').map(([k, v]) => (
              <div key={k} className="meter-row"><span className="lbl" style={{ textTransform: 'capitalize' }}>{k}</span><div className="meter"><i style={{ width: `${v}%` }} /></div><b>{v}</b></div>
            ))}
            {callResult.scores.pronunciation === undefined && <p className="small">Pronunciation was not assessed — it is only scored from real speech. Speak into the microphone next time to get a pronunciation score.</p>}
            <p style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)' }}>{callResult.overall} / 100</p>
            <p className="muted">💬 Reham: {callResult.feedback}</p>
            <p className="small">Saved to your Progress{callPosted ? ' and posted to the group feed.' : groupId ? '.' : ' (no group was picked, so nothing was posted to a group feed).'}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-sm" onClick={() => onReport({ title: 'Live Call Report', score: callResult.overall, rows: [['Topic', callResult.topic], ['Overall', `${callResult.overall} / 100`], ['Pronunciation', callResult.scores.pronunciation === undefined ? 'Not assessed (no speech)' : `${callResult.scores.pronunciation} / 100`], ['Fluency', callResult.scores.fluency], ['Grammar', callResult.scores.grammar], ['Vocabulary', callResult.scores.vocabulary], ['Participation', callResult.scores.participation]], strengths: ['You joined a live call and spoke in real time.'], improvements: ['Speak in the next call for longer turns.'], tips: [callResult.feedback] })}>📄 Print report</button>
              <button className="btn ghost btn-sm" onClick={() => setCallResult(null)}>Start another call</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TeamPanel({ group, onReport }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [repLevel, setRepLevel] = useState('all');
  async function load() {
    setOpen(true);
    try { setData(await api(`/api/groups/${group.id}/team`)); setErr(''); } catch (e) { setErr(humanError(e.message)); }
  }
  return (
    <div style={{ margin: '8px 0' }}>
      {!open ? <button className="btn soft btn-sm" onClick={load}>📊 Team progress (manager)</button> : (
        <div className="notice">
          <b>Team progress — {group.name}</b>
          {err && <div className="error">{err}</div>}
          {data && (
            <>
              <p className="small">{data.summary.members} members • {data.summary.active} started ({data.summary.completionRate}%) • team average {data.summary.avgScore ?? '—'}</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}>
                  <thead><tr style={{ textAlign: 'left' }}><th>Name</th><th>Lessons</th><th>Avg</th><th>XP</th><th>Cert</th><th>Report</th></tr></thead>
                  <tbody>{data.rows.map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.lessonsDone}</td><td>{r.avgScore ?? '—'}</td><td>{r.xp}</td><td>{r.certificates || '—'}</td><td><a href={`/api/groups/${group.id}/report-pdf?member=${r.id}&level=${repLevel}`} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>Print student report</a></td></tr>)}</tbody>
                </table>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                <select value={repLevel} onChange={(e) => setRepLevel(e.target.value)} aria-label="Report level" style={{ padding: '4px 6px' }}><option value="all">All levels</option>{['A1', 'A2', 'B1', 'B2', 'C1'].map((l) => <option key={l} value={l}>Level {l}</option>)}</select>
                <a className="btn btn-sm" style={{ textDecoration: 'none' }} href={`/api/groups/${group.id}/report-pdf?member=all&level=${repLevel}`} target="_blank" rel="noreferrer">📄 Print team report</a>
                <a className="btn btn-sm" style={{ textDecoration: 'none' }} href={`/api/groups/${group.id}/team?format=csv`}>⬇ Excel (CSV)</a>
                <button className="btn btn-sm ghost" onClick={() => onReport({ title: `Team Progress — ${group.name}`, score: data.summary.avgScore ?? 0, rows: [['Members', data.summary.members], ['Started', `${data.summary.active} (${data.summary.completionRate}%)`], ['Team average', data.summary.avgScore ?? '—'], ...data.rows.map((r) => [r.name, `${r.lessonsDone} lessons • avg ${r.avgScore ?? '—'} • ${r.xp} XP${r.certificates ? ' • cert ' + r.certificates : ''}`])], strengths: ['Progress is shown only to the team manager.'], improvements: [], tips: [] })}>📄 Preview summary</button>
              </div>
              <p className="small">Members are told that you can see their lessons, scores and XP. Reports do not include chat messages. Messages posted in the group are visible to its members, including you.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function GroupsTab({ user, groups, refresh, onReport }) {
  const [name, setName] = useState('');
  const [level, setLevel] = useState('B1');
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [err, setErr] = useState('');
  const [videoErr, setVideoErr] = useState('');
  const [chatErr, setChatErr] = useState('');
  const [discover, setDiscover] = useState([]);
  const [inviteInput, setInviteInput] = useState({});
  const [joinNote, setJoinNote] = useState('');
  const [groupNote, setGroupNote] = useState('');
  const [blockedIds, setBlockedIds] = useState([]);
  const [reports, setReports] = useState([]);
  const [reportNote, setReportNote] = useState('');
  useEffect(() => {
    api('/api/groups').then((d) => { setBlockedIds(d.blocked || []); setReports(d.reports || []); }).catch(() => {});
  }, [groups]);
  async function reportMsg(g, m) {
    try { await api(`/api/groups/${g.id}/report`, { method: 'POST', body: JSON.stringify({ targetUserId: m.userId, targetName: m.name, messageText: m.text, reason: 'Reported from group chat' }) }); setReportNote('Thank you — your report was saved and the group creator can see it.'); refresh(); } catch (e) { setReportNote(humanError(e.message)); }
  }
  async function blockUser(g, m) {
    try { const d = await api(`/api/groups/${g.id}/block`, { method: 'POST', body: JSON.stringify({ targetUserId: m.userId, block: true }) }); setBlockedIds(d.blocked || []); setReportNote(`You blocked ${m.name} — their messages are hidden for you.`); refresh(); } catch (e) { setReportNote(humanError(e.message)); }
  }
  useEffect(() => {
    api('/api/groups/discover').then((d) => setDiscover(d.groups || [])).catch(() => {});
  }, [groups]);
  async function create() {
    if (!name.trim()) { setErr('Please enter a group name.'); return; }
    try { await api('/api/groups', { method: 'POST', body: JSON.stringify({ name, level }) }); setName(''); setErr(''); refresh(); } catch (e) { setErr(humanError(e.message)); }
  }
  async function joinGroup(id) {
    try {
      const d = await api(`/api/groups/${id}/join`, { method: 'POST', body: JSON.stringify({ inviteCode: inviteInput[id] || '' }) });
      if (d.pending) { setJoinNote(d.message || 'Your request to join was sent to the group creator.'); }
      else { setJoinNote(''); refresh(); }
    } catch (e) { setErr(humanError(e.message)); }
  }
  async function approveJoin(groupId, userId, approve) {
    try { await api(`/api/groups/${groupId}/approve`, { method: 'POST', body: JSON.stringify({ userId, approve }) }); setGroupNote(approve ? 'Join request approved.' : 'Join request declined.'); refresh(); } catch (e) { setGroupNote(humanError(e.message)); }
  }
  async function sendMsg() {
    if (!msg.trim() || !sel) return;
    try { await api(`/api/groups/${sel.id}/messages`, { method: 'POST', body: JSON.stringify({ text: msg }) }); setMsg(''); setChatErr(''); refresh(); } catch (e) { setChatErr(humanError(e.message)); }
  }
  async function shareVideo() {
    if (!videoUrl.trim() || !sel) { setVideoErr('Please paste a YouTube link.'); return; }
    if (!youtubeId(videoUrl)) { setVideoErr('Please paste a YouTube link.'); return; }
    try { await api(`/api/groups/${sel.id}/videos`, { method: 'POST', body: JSON.stringify({ url: videoUrl, title: videoTitle || 'Shared video' }) }); setVideoUrl(''); setVideoTitle(''); setVideoErr(''); refresh(); } catch (e) { setVideoErr(humanError(e.message)); }
  }
  const current = sel ? groups.find((g) => g.id === sel.id) || sel : null;
  return (
    <div>
      <div className="card">
        <h2>👥 Study Groups</h2>
        <p className="muted">Create a group, join the chat, share videos and watch together. Groups are <b>private by default</b> — new members join with your invite code or with your approval. Only groups you have joined are listed below — other groups&apos; chats stay private until you join.</p>
        <label>New group name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Morning English Club" />
        <label>Level</label>
        <select className="select" value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((lv) => <option key={lv}>{lv}</option>)}</select>
        {err && <div className="error">{err}</div>}
        <button className="btn block" onClick={create}>Create group</button>
      </div>
      {groups.map((g) => (
        <div key={g.id} className="card">
          <h3>{g.name} <span className="pill">{g.level}</span> <span className="pill">🔒 Private</span></h3>
          <p className="small">{g.members.length} member{g.members.length === 1 ? '' : 's'} • {g.messages.length} messages • {g.videos.length} videos</p>
          {g.creatorId === user.id && <TeamPanel group={g} onReport={onReport} />}
          {g.inviteCode && <p className="small">🔑 <b>Invite code:</b> <b>{g.inviteCode}</b> — share it only with people you trust. New members need this code, or your approval below.</p>}
          {g.creatorId === user.id && (g.pending || []).length > 0 && (
            <div className="notice">
              <b>Join requests waiting for your approval:</b>
              {(g.pending || []).map((p) => (
                <div key={p.userId} style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                  <span style={{ flex: 1 }}>{p.name}</span>
                  <button className="btn btn-sm" onClick={() => approveJoin(g.id, p.userId, true)}>Approve</button>
                  <button className="btn ghost btn-sm" onClick={() => approveJoin(g.id, p.userId, false)}>Decline</button>
                </div>
              ))}
            </div>
          )}
          {groupNote && <div className="success">{groupNote}</div>}
          <button className="btn btn-sm" onClick={() => setSel(sel?.id === g.id ? null : g)}>{sel?.id === g.id ? 'Close' : 'Open group'}</button>
          {sel?.id === g.id && current && (
            <div style={{ marginTop: 12 }}>
              <h3>Group chat</h3>
              {reportNote && <div className="notice">{reportNote}</div>}
              {reports.filter((r) => r.groupId === current.id).length > 0 && current.creatorId === user.id && (
                <div className="notice"><b>Reports in this group (only you, the creator, see these):</b>
                  {reports.filter((r) => r.groupId === current.id).map((r) => <div key={r.id} className="small" style={{ marginTop: 4 }}>“{r.messageText}” — reported by {r.reporterName} about {r.targetName} ({new Date(r.at).toLocaleDateString()})</div>)}
                </div>
              )}
              <div className="chat-box">
                {current.messages.filter((m) => !blockedIds.includes(m.userId)).map((m, i) => (
                  <div key={i} className="chat-msg"><b>{m.name}:</b> {m.text} <span className="small">({new Date(m.at).toLocaleTimeString()})</span>
                    {m.userId !== user.id && m.userId !== 'mia' && (
                      <span style={{ marginLeft: 6 }}>
                        <button className="btn ghost btn-sm" onClick={() => reportMsg(current, m)}>Report</button>{' '}
                        <button className="btn ghost btn-sm" onClick={() => blockUser(current, m)}>Block</button>
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" style={{ margin: 0 }} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a message…" />
                <button className="btn" onClick={sendMsg}>Send</button>
              </div>
              {chatErr && <div className="error">{chatErr}</div>}
              <h3 style={{ marginTop: 14 }}>🎬 Watch Together</h3>
              <label>YouTube link</label>
              <input className="input" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
              <label>Title / discussion prompt</label>
              <input className="input" value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} placeholder="e.g. Watch this and tell us: what did you learn?" />
              {videoErr && <div className="error">{videoErr}</div>}
              <button className="btn soft block" onClick={shareVideo}>Share video with the group</button>
              {current.videos.map((v, i) => {
                const id = youtubeId(v.url);
                return (
                  <div key={i} style={{ marginTop: 12 }}>
                    <b>{v.title}</b> <span className="small">shared by {v.by}</span>
                    {id ? <div className="video-wrap"><iframe src={`https://www.youtube.com/embed/${id}`} title={v.title} allowFullScreen /></div> : <p className="small">{v.url}</p>}
                    <p className="small">💬 Discussion prompt: What did you think of this video? Share one new word and one new idea in the chat above.</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
      {groups.length === 0 && <p className="muted center">No groups yet — create the first one above!</p>}
      <div className="card">
        <h2>🔍 Discover groups</h2>
        <p className="muted">Groups are private — you can see a group&apos;s <b>name only</b> here. Join with its invite code, or send a request to the creator for approval. <b>Note:</b> the group creator (team manager) can see your lessons, scores and XP. Everyone in the group, including the manager, can read messages you post to that group.</p>
        {joinNote && <div className="notice">{joinNote}</div>}
        {discover.length === 0 && <p className="muted">No other groups to discover right now.</p>}
        {discover.map((g) => (
          <div key={g.id} className="lesson-row" style={{ flexWrap: 'wrap' }}>
            <div><b>{g.name}</b><div className="small">🔒 Private group</div></div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <input className="input" style={{ width: 130, margin: 0, padding: '8px 10px' }} value={inviteInput[g.id] || ''} onChange={(e) => setInviteInput((prev) => ({ ...prev, [g.id]: e.target.value.toUpperCase() }))} placeholder="Invite code" />
              <button className="btn btn-sm" onClick={() => joinGroup(g.id)}>Join / Request</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function ChangePasswordCard({ user }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setErr(''); setOk(''); setBusy(true);
    try {
      await api('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
      setOk('Password changed. Your other signed-in devices have been signed out; this device stays signed in.');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (e2) { setErr(humanError(e2.message)); } finally { setBusy(false); }
  }
  return (
    <div className="card">
      <h2>🔑 My account — change password</h2>
      <p className="muted">Signed in as <b>{user?.email || ''}</b> — your current password is required, so nobody else can change it for you.</p>
      <form onSubmit={submit}>
        <label>Current password</label>
        <input className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        <label>New password</label>
        <input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" required />
        <label>Confirm new password</label>
        <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        {err && <div className="error">{err}</div>}
        {ok && <div className="success">{ok}</div>}
        <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : 'Change my password'}</button>
      </form>
    </div>
  );
}

function ChangeNameCard({ user, onUserChanged }) {
  const [name, setName] = useState(user?.name || '');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setErr(''); setOk(''); setBusy(true);
    try {
      const d = await api('/api/auth/change-name', { method: 'POST', body: JSON.stringify({ name }) });
      setOk(`Done — Reham will now call you ${firstName(d.user)}.`);
      if (onUserChanged) onUserChanged(d.user);
    } catch (e2) { setErr(humanError(e2.message)); } finally { setBusy(false); }
  }
  return (
    <div className="card">
      <h2>✏️ My account — your name</h2>
      <p className="muted">Reham addresses you by your first name everywhere — in greetings, feedback, Live Talk and role-plays. Change it here and it updates immediately.</p>
      <form onSubmit={submit}>
        <label>Display name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
        {err && <div className="error">{err}</div>}
        {ok && <div className="success">{ok}</div>}
        <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : 'Save my name'}</button>
      </form>
    </div>
  );
}

function ProgressTab({ user, progress, refresh, onReport, onUserChanged }) {
  const badges = earnedBadges(progress, progress?.groupMessageCount);
  const goal = weeklyGoal(progress);
  const [interviews, setInterviews] = useState([]);
  const [live, setLive] = useState([]);
  useEffect(() => {
    api('/api/interviews').then((d) => setInterviews(d.interviews || [])).catch(() => {});
    api('/api/live/history').then((d) => setLive(d.liveSessions || [])).catch(() => {});
  }, []);
  const certs = progress?.certificates || [];
  const history = (progress?.history || []).map(h => ({ ...h, ...classifyAttempt(h) }));
  const perSkill = {};
  for (const h of history) {
    if (h.skill) { perSkill[h.skill] = perSkill[h.skill] || []; perSkill[h.skill].push(h.score); }
  }
  return (
    <div>
      <div className="card">
        <h2>📈 Your Progress</h2>
        <div className="stat-grid">
          <div className="stat"><b>{progress?.xp || 0}</b><span>Total XP</span></div>
          <div className="stat"><b>{progress?.streak || 0} 🔥</b><span>Day streak</span></div>
          <div className="stat"><b>{certs.length}</b><span>Certificates</span></div>
        </div>
        <PlacementTest progress={progress} refresh={refresh} />
        {(() => { const ck = progress?.checks || {}; const grp = (pre) => { const v = Object.entries(ck).filter(([k]) => k.startsWith(pre)).map(([, x]) => x); return { n: v.length, avg: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null }; }; const ph = grp('phonics:'), gr = grp('grammar:'), wp = grp('pattern:'); return (<div className="notice" style={{ margin: '8px 0' }}><b>Level and quick checks</b><br />🎯 Estimated starting level: {progress?.placement ? `${progress.placement.level} (${progress.placement.correct} of ${progress.placement.n} right)` : 'not taken yet'}<br />🔤 Sounds: {ph.n} of 44 done{ph.avg !== null ? ` · best average ${ph.avg}%` : ''}<br />🧩 Word patterns: {wp.n} checked{wp.avg !== null ? ` · best average ${wp.avg}%` : ''}<br />📘 Grammar: {gr.n} rules checked{gr.avg !== null ? ` · best average ${gr.avg}%` : ''}<br />🎤 Say-it transcript match: {(() => { const v = Object.values(progress?.speak || {}).filter((x) => typeof x === 'number'); return v.length ? `${v.length} words · best average ${Math.round(v.reduce((a, b) => a + b, 0) / v.length)}% (approximate, recognition-based)` : 'not tried yet'; })()}</div>); })()}
        <h3>Per-level progress</h3>
        {LEVELS.map((lv) => {
          const comp = levelCompletion(progress, lv);
          return (
            <div key={lv} className="meter-row"><span className="lbl">{lv} — {LEVEL_INFO[lv].name}</span><div className="meter"><i style={{ width: `${comp.pct}%` }} /></div><b>{comp.done}/{comp.total} • {comp.pct}% • avg {comp.avg}%</b></div>
          );
        })}
        <h3>Per-skill scores</h3>
        {Object.keys(perSkill).length === 0 && <p className="muted">No scores yet — finish a lesson to see your skills here.</p>}
        {Object.entries(perSkill).map(([k, vals]) => (
          <div key={k} className="meter-row"><span className="lbl">{k}</span><div className="meter"><i style={{ width: `${Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)}%` }} /></div><b>{Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)}</b></div>
        ))}
      </div>
      <ChangePasswordCard user={user} />
      <ChangeNameCard user={user} onUserChanged={onUserChanged} />
      <div className="card">
        <h2>🏅 Badge shelf</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {BADGES.map((b) => (
            <div key={b.id} className="card" style={{ margin: 0, padding: 10, textAlign: 'center', width: 110, opacity: badges.includes(b.id) ? 1 : 0.45 }} title={b.desc}>
              <div style={{ fontSize: 26 }}>{b.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 800 }}>{b.name}</div>
              <div className="small">{badges.includes(b.id) ? 'Earned!' : 'Not yet'}</div>
            </div>
          ))}
        </div>
        <p className="small">Badges: First Lesson, 7-Day Streak, Brave Speaker (5 voice answers), Group Helper (10 group messages), Perfect Score (100 on a lesson).</p>
        <h2>🎯 Weekly goal</h2>
        <p className="muted">{goal.done >= goal.target ? 'Weekly goal done — lovely work! A little rest is fine too.' : `This week: ${goal.done} of ${goal.target} lessons. ${goal.remaining === 1 ? 'One more when you feel like it — no rush.' : 'A little each day is plenty.'}`}</p>
        <h2>🏅 Certificates</h2>
        {certs.length === 0 && <p className="muted">Certificates unlock when you complete at least 30 lesson quizzes in a level with scores of 70% or more, and your level average is 70% or more. Role-play scenarios are separate and do not count.</p>}
        {certs.map((c, i) => (
          <div key={i} className="cert">
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: 'var(--warnink)' }}>MUFA ENGLISH CERTIFICATE</div>
            <h3>Level {c.level} — {LEVEL_INFO[c.level]?.name}</h3>
            <p className="muted">Awarded to {user.name} • Average score {c.avg}% • {c.lessonsCompleted ? `${c.lessonsCompleted} lessons completed` : ''} • {new Date(c.at).toLocaleDateString()}</p>
            <button className="btn btn-sm" onClick={() => onReport({
              title: `Practice certificate: Level ${c.level}`,
              rows: [
                ['Level', `${c.level} (${LEVEL_INFO[c.level]?.name})`],
                ['Level average at award', `${c.avg}%`],
                ...(Number.isFinite(c.lessonsCompleted) ? [['Lessons completed at award', c.lessonsCompleted]] : []),
                ...(Number.isFinite(c.qualifyingLessons) ? [['Quizzes with 70% or more', c.qualifyingLessons]] : []),
                ['Awarded', new Date(c.at).toLocaleDateString()],
              ],
              footer: 'Awarded for meeting MUFA’s practice requirements. This does not certify language proficiency or indicate that every lesson in the level was completed.',
            })}>📄 Print certificate</button>
          </div>
        ))}
      </div>
      <div className="card">
        <h2>🎓 Saved interviews</h2>
        {interviews.length === 0 && <p className="muted">No interviews yet.</p>}
        {interviews.map((iv) => (
          <div key={iv.id} className="lesson-row">
            <div><b>{iv.subject}</b><div className="small">{new Date(iv.at).toLocaleDateString()}{iv.type ? ` · ${INTERVIEW_TYPES[iv.type]?.label || iv.type}` : ''}{iv.difficulty && iv.difficulty !== 'standard' ? ` · ${INTERVIEW_DIFFICULTIES[iv.difficulty]?.label || iv.difficulty}` : ''}</div></div>
            <div style={{ textAlign: 'right' }}><span className="score">{Number.isFinite(iv.final) ? iv.final : iv.overall}/100</span><div className="small muted">{Number.isFinite(iv.final) ? 'Final evaluation' : 'Interview score only'}</div></div>
          </div>
        ))}
        <h2 style={{ marginTop: 16 }}>📞 Live session history</h2>
        {live.length === 0 && <p className="muted">No live sessions yet.</p>}
        {live.map((s) => (
          <div key={s.id} className="lesson-row">
            <div><b>{s.topic}</b><div className="small">{new Date(s.at).toLocaleDateString()}</div></div>
            <span className="score">{s.overall}/100</span>
          </div>
        ))}
      </div>
      <div className="card">
        <h2>📝 Practice history</h2>
        {history.length === 0 && <p className="muted">Your lessons, coach answers, live talks and interviews will appear here.</p>}
        {history.slice(0, 15).map((h, i) => (
          <div key={i} className="lesson-row">
            <div><b>{h.type}</b><div className="small">{h.level || ''} {h.skill} · {h.modality === 'unknown' ? 'input not recorded' : h.modality} • {new Date(h.at).toLocaleDateString()}</div></div>
            <span className="score">{h.score}/100</span>
          </div>
        ))}
        <button className="btn ghost btn-sm" onClick={refresh}>↻ Refresh</button>
      </div>
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState(null);
  const first = firstName(user);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(false);
  const [tab, setTab] = useState('home');
  const ieltsActive = useRef(false);
  const canLeave = () => !ieltsActive.current || window.confirm('Leave this IELTS practice? Answers and recordings from this attempt will be lost.');
  const [progress, setProgress] = useState(null);
  const [groups, setGroups] = useState([]);
  const [report, setReport] = useState(null);
  const [vocabLevel, setVocabLevel] = useState(null);
  const [ttsError, setTtsError] = useState('');
  const [lite3D, setLite3D] = useState(false);
  const [dark, setDark] = useState(false);
  const [accent, setAccent] = useState(null);
  useEffect(() => {
    const syncAccent = () => setAccent(getVariety());
    syncAccent();
    window.addEventListener('mufa-variety', syncAccent);
    return () => window.removeEventListener('mufa-variety', syncAccent);
  }, []);
  const [installEvt, setInstallEvt] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [miaCaption, setMiaCaption] = useState('');
  const [announcements, setAnnouncements] = useState([]);
  async function dismissAnnouncement(id) {
    try { await api(`/api/announcements/${id}/dismiss`, { method: 'POST' }); } catch (e) {}
    setAnnouncements((a) => a.filter((x) => x.id !== id));
  }
  useEffect(() => {
    if (!user) return;
    api('/api/announcements').then((d) => setAnnouncements(d.announcements || [])).catch(() => {});
  }, [user]);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('mufa-theme');
      if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) { setDark(true); document.documentElement.setAttribute('data-theme', 'dark'); }
    } catch (e) {}
    const onPrompt = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const onSpeak = (e) => { const d = e.detail; if (!d || !d.text) return; setMiaCaption(d.caption === undefined ? d.text : d.caption || ''); };
    window.addEventListener('mufa-mia-speaking', onSpeak);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('mufa-mia-speaking', onSpeak); };
  }, []);
  function toggleTheme() {
    setDark((v) => {
      const next = !v;
      try { window.localStorage.setItem('mufa-theme', next ? 'dark' : 'light'); } catch (e) {}
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
      return next;
    });
  }
  useEffect(() => {
    try { if (window.localStorage.getItem('mufa-lite-3d') === '1') setLite3D(true); } catch (e) {}
  }, []);
  function toggleLite3D() {
    setLite3D((v) => {
      const next = !v;
      try { window.localStorage.setItem('mufa-lite-3d', next ? '1' : '0'); } catch (e) {}
      return next;
    });
  }

  useEffect(() => {
    const h = (e) => { setTtsError(e.detail || 'Audio is not available on this device.'); setTimeout(() => setTtsError(''), 9000); };
    window.addEventListener('mufa-tts-error', h);
    return () => window.removeEventListener('mufa-tts-error', h);
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const d = await api('/api/progress');
      setProgress(d.progress);
      const g = await api('/api/groups');
      setGroups(g.groups || []);
    } catch (e) {
      if (e.message === 'storage_not_configured' || /storage_not_configured/.test(e.message)) setStorageError(true);
    }
  }, [user]);

  useEffect(() => {
    api('/api/auth/me')
      .then((d) => { if (d.user) setUser(d.user); })
      .catch((e) => { if (/storage_not_configured/.test(e.message)) setStorageError(true); })
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  async function signOut() {
    try { await api('/api/auth/signout', { method: 'POST' }); } catch (e) {}
    stopSpeak();
    setUser(null); setProgress(null); setGroups([]); setTab('home');
  }

  if (loading) return <div className="app"><div className="main center" style={{ paddingTop: 80 }}><MiaAvatar size={90} /><p className="muted">Loading MUFA English…</p></div></div>;
  if (!user) return <AuthScreen storageError={storageError} lite3D={lite3D} onAuthed={(u) => { setUser(u); setTab('home'); }} />;

  return (
    <div className="app">
      <div className="topbar">
        <div className="topbar-main">
          <div className="topbar-brand">
            <h1>MUFA <span>English</span></h1>
            <div className="sub">Hi {first} — Learn English with Reham</div>
          </div>
          <div className="topbar-actions">
            <span className="xp-pill" title="Your XP and streak">⭐ {progress?.xp || 0} XP · 🔥 {progress?.streak || 0}</span>
            <button className="topbar-menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Menu" title="Menu — display, 3D mode and account">{first.slice(0, 1).toUpperCase()}</button>
          </div>
        </div>
        {menuOpen && (
          <>
            <button className="menu-overlay" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
            <div className="topbar-menu" role="menu">
              <div className="topbar-menu-user"><b>{user.name}</b><span>{user.email}</span></div>
              <button role="menuitem" onClick={() => { toggleTheme(); setMenuOpen(false); }}>{dark ? '☀️ Light mode' : '🌙 Dark mode'}</button>
              <button role="menuitem" onClick={() => { toggleLite3D(); setMenuOpen(false); }}>{lite3D ? '✨ Use 3D mode' : '🪶 Lite mode'}</button>
              <div className="small" style={{ padding: '6px 12px 4px', fontWeight: 700 }}>English variety</div>
              <div role="group" aria-label="English variety" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '0 8px 8px' }}>
                {VARIETIES.map((v) => {
                  const selected = varietyOrDefault() === v.id;
                  return <button key={v.id} className={`btn btn-sm ${selected ? '' : 'ghost'}`} role="menuitemradio" aria-checked={selected} style={{ minHeight: 44, flex: '1 1 110px' }} onClick={() => { if (accent !== v.id) { stopLessonAudio(); stopSpeak(); setVariety(v.id); } }}>
                    {v.label}{selected && <span aria-hidden="true"> ✓</span>}
                  </button>;
                })}
              </div>
              {installEvt && <button role="menuitem" onClick={() => { installEvt.prompt(); setInstallEvt(null); setMenuOpen(false); }}>⬇ Install app</button>}
              <button role="menuitem" onClick={() => { setMenuOpen(false); signOut(); }}>⇄ Switch account</button>
              <button role="menuitem" onClick={() => { setMenuOpen(false); signOut(); }}>Sign out</button>
            </div>
          </>
        )}
      </div>
      {miaCaption && <div className="main" style={{ paddingBottom: 0 }}><div className="notice" aria-live="polite"><b>Reham says:</b> {miaCaption}</div></div>}
      {announcements.map((a) => (
        <div key={a.id} className="main" style={{ paddingBottom: 0 }}>
          <div className="notice" style={{ background: 'var(--okbg)', borderColor: '#a7f3d0', color: 'var(--okink)' }} role="status">
            <b>📣 Announcement{a.fromName ? ` from ${a.fromName}` : ''}:</b> {a.text}
            <button className="btn ghost btn-sm" style={{ marginLeft: 8 }} onClick={() => dismissAnnouncement(a.id)}>Dismiss</button>
          </div>
        </div>
      ))}
      {storageError && <div className="main"><div className="notice"><b>Storage not configured:</b> progress and groups cannot be saved until BLOB_STORE_ID is set in Vercel. Lessons still work on this device.</div></div>}
      {ttsError && <div className="main" style={{ paddingBottom: 0 }}><div className="error" role="alert">🔇 {ttsError} <button className="btn ghost btn-sm" style={{ marginLeft: 8 }} onClick={() => setTtsError('')}>Dismiss</button></div></div>}
      <div className="main">
        {tab === 'home' && <HomeTab accent={accent} user={user} progress={progress} goTab={setTab} lite3D={lite3D} />}
        {tab === 'learn' && <LearnTab user={user} progress={progress} refresh={refresh} onReport={setReport} lite3D={lite3D} onOpenVocab={(lv) => { setVocabLevel(lv); setTab('vocab'); }} />}
        {tab === 'coach' && <CoachTab user={user} progress={progress} refresh={refresh} onReport={setReport} lite3D={lite3D} />}
        {tab === 'live' && <LiveTab user={user} groups={groups} refresh={refresh} onReport={setReport} lite3D={lite3D} onToggleLite={toggleLite3D} />}
        {tab === 'groups' && <GroupsTab user={user} groups={groups} refresh={refresh} onReport={setReport} />}
        {tab === 'progress' && <ProgressTab user={user} progress={progress} refresh={refresh} onReport={setReport} onUserChanged={setUser} />}
        {tab === 'grammar' && <GrammarTab user={user} progress={progress} refresh={refresh} />}
        {tab === 'vocab' && <VocabTab user={user} progress={progress} initialLevel={vocabLevel} />}
        {tab === 'phonics' && <PhonicsTab user={user} progress={progress} refresh={refresh} />}
        {tab === 'interview' && <InterviewTab user={user} progress={progress} refresh={refresh} onReport={setReport} lite3D={lite3D} />}
        {tab === 'ielts' && <IeltsTab activeRef={ieltsActive} onReport={setReport} onHome={() => setTab('home')} />}
      </div>
      <nav className="bottomnav">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => { if (!canLeave()) return; stopSpeak(); setTab(t.id); }}>
            <span className="ico">{t.ico}</span>{t.label}
          </button>
        ))}
      </nav>
      {report && <Report title={report.title} user={user} score={report.score} rows={report.rows || []} strengths={report.strengths} improvements={report.improvements} tips={report.tips} footer={report.footer} onClose={() => setReport(null)} />}
    </div>
  );
    }
