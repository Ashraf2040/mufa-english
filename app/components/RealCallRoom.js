// Real 1-to-1 / small-group call room (PeerJS mesh, 2-4 people).
// Reham is a facilitator: a speaking prompt every 90s, and a private
// per-person participation note shown only to that person after the call
// in the existing end-of-call report. Pronunciation is only ever scored
// from real speech recognition and is labelled an estimate.
//
// Zoom-style features (all peer-to-peer, nothing uploaded):
//  - Share screen (desktop / Android Chrome). iOS Safari cannot share
//    a screen — the UI says so honestly.
//  - Share material: a PDF renders for everyone with synced pages
//    (pdf.js); a PowerPoint (.pptx) is shared as a downloadable file
//    and presented via screen share — slides do NOT render natively,
//    and the UI says exactly that.
//  - Shared whiteboard: pen strokes sync live; host can clear/lock.
//  - Stage layout: while anything is shared, it fills the main area
//    and videos shrink to a filmstrip; the active speaker gets a ring.
//  - Recording (host only): MediaRecorder composites stage + videos
//    and saves a .webm on the host's device. Everyone sees a red
//    "Recording" notice while it runs — no hidden recording.
'use client';
import { useEffect, useRef, useState } from 'react';
import { useCallRoom } from '../lib/useCallRoom';
import { useCallRecorder } from '../lib/useCallRecorder';
import { cleanText } from '../lib/safety';
import { roomPost } from '../lib/meetingAdmission';
import { miaReplyFor } from '../lib/mia';
import { firstName } from '../lib/personalize';
import Whiteboard from './Whiteboard';
import MaterialStage from './MaterialStage';
import { MiaAvatar } from './Avatar';
import { speak } from '../lib/speech';

const PROMPTS = [
  'Introduce yourself in 30 seconds: name, where you are from, one thing you love.',
  'Describe your perfect weekend — where, with who, and what would you do?',
  'Talk about a book or film you love. What happens, and why do you love it?',
  'What would you do with one million dollars? Be specific!',
  'Describe your hometown to a visitor. What should they see first?',
  'Talk about food you love to cook or eat. How do you make it?',
  'Ask your friend a question about their day — then answer it yourself too.',
  'Give your opinion: is it better to learn English alone or with friends? Why?',
];

function initialsOf(label) {
  const parts = String(label || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  const s = (parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
  return s.toUpperCase();
}

export function VideoTile({ stream, label, mine, active, small, note, camOff, hand, tileMuted, initials }) {
  const ref = useRef(null);
  const [picture, setPicture] = useState(false);
  const hasVideo = Boolean(stream?.getVideoTracks().some((t) => t.readyState === 'live'));
  const showVideo = Boolean(hasVideo && !camOff);
  const attach = Boolean(stream && (!mine || showVideo));
  useEffect(() => {
    const element = ref.current;
    if (!element || !attach) return undefined;
    setPicture(false);
    // Local previews never receive the mic or captured screen audio.
    // Keep the original stream for sending and recording.
    element.srcObject = mine ? new MediaStream(stream.getVideoTracks()) : stream;
    return () => { element.pause(); element.srcObject = null; };
  }, [stream, mine, attach]);
  return (
    <figure className="video-tile" style={{ position: 'relative', borderRadius: small ? 10 : 16, overflow: 'hidden', background: showVideo ? '#0b1f1e' : '#f0fdfa', margin: 0, minHeight: small ? 72 : 140, flex: small ? '0 0 132px' : undefined, outline: active ? '3px solid #f59e0b' : '3px solid transparent', outlineOffset: 1 }}>
      {attach && <video ref={ref} autoPlay playsInline muted={mine} onPlaying={(e) => setPicture(e.currentTarget.videoWidth > 0)} onLoadedData={(e) => setPicture(e.currentTarget.videoWidth > 0)} onEmptied={() => setPicture(false)} style={showVideo ? { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } : { position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} aria-hidden={!showVideo} />}
      {(!showVideo || !picture) && (
        <div className="video-placeholder" aria-label={`${label} — ${showVideo ? 'waiting for picture' : 'camera off'}`}>
          <div className="initials">{initials || initialsOf(label)}</div>
          {note && <div className="vp-note">{note}</div>}
        </div>
      )}
      {hand && <span className="hand-badge" role="img" aria-label="hand raised">✋</span>}
      <figcaption style={{ position: 'absolute', left: 6, bottom: 6, color: '#fff', background: '#0f766ecc', padding: '2px 8px', borderRadius: 999, fontSize: small ? 11 : 12 }}>{label}{tileMuted ? ' 🔇' : ''}{active ? ' 🎙️' : ''}</figcaption>
    </figure>
  );
}

// Reham facilitates as a labelled AI coach: her photo (with a gentle
// breathing idle motion and a pulse while she speaks), never pretending
// to be a human participant.
function RehamCoachTile({ small }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    const h = (e) => setSpeaking(!!e.detail?.speaking);
    window.addEventListener('mufa-mia-speaking', h);
    return () => window.removeEventListener('mufa-mia-speaking', h);
  }, []);
  return (
    <figure className={`video-tile coach-tile${speaking ? ' speaking' : ''}`} style={{ position: 'relative', borderRadius: small ? 10 : 16, overflow: 'hidden', margin: 0, minHeight: small ? 72 : 140, flex: small ? '0 0 132px' : undefined, outline: speaking ? '3px solid #14b8a6' : '3px solid transparent', outlineOffset: 1 }}>
      <div className="coach-photo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: small ? 72 : 140, background: 'linear-gradient(160deg,var(--okbg),var(--tint))' }}>
        <MiaAvatar size={small ? 52 : 92} />
      </div>
      <figcaption style={{ position: 'absolute', left: 6, bottom: 6, color: '#fff', background: '#0f766ecc', padding: '2px 8px', borderRadius: 999, fontSize: small ? 11 : 12 }}>Reham <span style={{ background: '#f59e0b', color: '#111', borderRadius: 999, padding: '0 6px', fontSize: small ? 9 : 10, fontWeight: 700 }}>AI coach</span>{speaking ? ' 🎙️' : ''}</figcaption>
    </figure>
  );
}

export function CreateRoomCard({ userName }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState(userName || '');
  const [video, setVideo] = useState(true);
  const [copied, setCopied] = useState(false);
  const [under13, setUnder13] = useState(false);
  const [coach, setCoach] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  async function make() {
    setCreating(true); setCreateError('');
    try {
      const res = await roomPost({ action: 'create' });
      if (!res.ok) throw Error(res.status === 401 ? 'Sign in to MUFA first to create a room.' : res.status === 429 ? 'You have reached the room-code limit. Use a recent code or try again later.' : 'Could not create a room code. Try again.');
      setCode((await res.json()).code); setCopied(false);
    } catch (e) { setCreateError(e.message); }
    finally { setCreating(false); }
  }
  const coachParam = coach ? '&coach=1' : '';
  const link = code ? `${typeof window !== 'undefined' ? window.location.origin : ''}/live/${code}${coach ? '?coach=1' : ''}` : '';
  return (
    <div className="card">
      <h2>📞 Real Call Room — call a friend</h2>
      <p className="muted">A real audio/video call between real people (2–4 friends) — just you and your friends, Zoom-style. <b>Best for 2–4 people.</b> In the room you can share your screen, share a PDF or PowerPoint, draw on a shared whiteboard, and the host can record the call to their device. Want Reham (the AI coach) in the room too? Tick the box below before creating the code. Calls use direct connections only for now and may not connect on some networks. iOS Safari: tap the page once before audio plays. Screen sharing and recording do not work on iPhone Safari — use desktop or Android Chrome for those.</p>
      <label>Your name (shown to friends)</label>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}><input type="checkbox" checked={coach} onChange={(e) => setCoach(e.target.checked)} /> Include AI coach (Reham) — speaking prompts and chat replies in the room</label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}><input type="checkbox" checked={under13} onChange={(e) => setUnder13(e.target.checked)} /> I am under 13 — my parent or teacher approved this call</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        <button className="btn" onClick={make} disabled={creating}>{creating ? 'Creating room code…' : 'Create a room code'}</button>
        <button className={`btn ${video ? '' : 'ghost'} btn-sm`} onClick={() => setVideo(true)}>Video on</button>
        <button className={`btn ${video ? 'ghost' : ''} btn-sm`} onClick={() => setVideo(false)}>Audio only</button>
      </div>
      {under13 === false && <p className="small">Under 13? Only join rooms created by a parent or teacher-approved account — tick the box above to confirm a parent or teacher approved this call.</p>}
      {createError && <p className="error" role="alert">{createError}</p>}
      {code && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 30, fontWeight: 900, letterSpacing: 4, textAlign: 'center', margin: '6px 0' }}>{code}</p>
          <p className="small center">Share this code only with friends you trust. They can request to join, but only you can approve them. Codes expire after 12 hours.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-sm" onClick={() => { navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => setCopied(true)); }}>Copy invite link</button>
            <a className="btn soft btn-sm" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(`Join my MUFA English call! Room code ${code}: ${link}`)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <a className="btn btn-sm" style={{ textDecoration: 'none' }} href={`/live/${code}?host=1&name=${encodeURIComponent(name || 'Student')}&video=${video ? '1' : '0'}${coachParam}`}>Start as host →</a>
          </div>
          {copied && <p className="success">Invite link copied!</p>}
        </div>
      )}
    </div>
  );
}

export default function RealCallRoom({ code, name, isHost, video, audio = true, coach = false, onLeave }) {
  const first = firstName({ name });
  const [attempt, setAttempt] = useState(0);
  const [wantsCamera, setWantsCamera] = useState(video);
  const [wantsMic, setWantsMic] = useState(audio);
  const [report, setReport] = useState(null);
  const inRoom = report === null;
  // Declare simultaneous microphone and speaker use before device setup.
  // Safari can otherwise change the audio route as media elements come and go.
  useEffect(() => {
    if (!inRoom || !audio) return undefined;
    const session = navigator.audioSession;
    if (!session) return undefined;
    const previous = session.type;
    try { session.type = 'play-and-record'; } catch { return undefined; }
    return () => {
      try { if (session.type === 'play-and-record') session.type = previous; } catch { /* Browser owns the route. */ }
    };
  }, [inRoom, audio]);
  const room = useCallRoom(code, name, { video: wantsCamera, audio: wantsMic, isHost, attempt });
  const { local, remotes, chat, setChat, error, muted, connected, send, toggleMute, toggleCamera, cameraOff, toggleHand, handRaised, hands, remove, leave, mediaChecking, mediaIssues, micTrack, cameraTrack, peerLinked, admission, requests, decideAdmission, hostLeaseWarning } = room;
  // Honest connecting state: if the peer has not connected after 10s,
  // say why and offer a Retry instead of spinning forever.
  const [slowConnect, setSlowConnect] = useState(false);
  useEffect(() => {
    setSlowConnect(false);
    if (connected || error) return undefined;
    const t = setTimeout(() => setSlowConnect(true), 10000);
    return () => clearTimeout(t);
  }, [connected, error, attempt]);
  // Honest link state for guests: the call server answered, but no data
  // channel to the host opened. Before, this hung on "Waiting for
  // friends…" forever with no explanation. After 12s, say what is wrong
  // and offer a Retry.
  const [linkStuck, setLinkStuck] = useState(false);
  useEffect(() => {
    setLinkStuck(false);
    if (isHost || !connected || peerLinked || error) return undefined;
    const t = setTimeout(() => setLinkStuck(true), 12000);
    return () => clearTimeout(t);
  }, [isHost, connected, peerLinked, error, attempt]);
  const { screenRemotes, myScreen, isSharingScreen, startScreenShare, stopScreenShare, screenShareSupported, isIOS,
    stage, broadcastStage, material, materialBytes, shareMaterial, setMaterialPage, stopMaterial,
    boardStrokes, boardLocked, pushStroke, clearBoard, setBoardLock, openWhiteboard,
    recording, broadcastRecording, activeSpeaker } = room;
  const [text, setText] = useState('');
  const [promptIdx, setPromptIdx] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);
  const [unread, setUnread] = useState(0);
  const seenRef = useRef(0);
  const [turns, setTurns] = useState(0);
  const [words, setWords] = useState(0);
  const prevReply = useRef('');
  const [filterNote, setFilterNote] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [recSecs, setRecSecs] = useState(0);
  const fileRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const rec = useCallRecorder({ local, remotes, screenRemotes, myScreen, stage, stageCanvasRef, roomCode: code, onStateChange: (on) => broadcastRecording(on) });

  useEffect(() => {
    if (!coach) return undefined;
    const t = setInterval(() => setPromptIdx((i) => (i + 1) % PROMPTS.length), 90000);
    return () => clearInterval(t);
  }, [coach]);
  // Unread chat badge while the panel is closed.
  useEffect(() => {
    if (chatOpen) { seenRef.current = chat.length; setUnread(0); }
    else setUnread(Math.max(0, chat.length - seenRef.current));
  }, [chat, chatOpen]);
  // Reham speaks each prompt aloud, sentence by sentence with short
  // pauses (natural pacing). The text always shows too; the voice is
  // the device speech voice, and the tile is honestly labelled AI coach.
  const spokeOnce = useRef(false);
  useEffect(() => {
    if (!connected || !coach || (!isHost && admission !== 'admitted')) return undefined;
    const parts = PROMPTS[promptIdx].split(/(?<=[.!?])\s+/).filter(Boolean);
    let cancelled = false;
    const t = setTimeout(() => {
      const speakPart = (i) => {
        if (cancelled || i >= parts.length) return;
        speak(parts[i], () => { if (!cancelled) setTimeout(() => speakPart(i + 1), 650); });
      };
      speakPart(0);
    }, spokeOnce.current ? 400 : 2500); // first prompt: let the call settle
    spokeOnce.current = true;
    return () => { cancelled = true; clearTimeout(t); };
  }, [promptIdx, connected, coach, isHost, admission]);
  // Recording elapsed time, shown to everyone while recording.
  useEffect(() => {
    if (!recording.on) { setRecSecs(0); return undefined; }
    const started = recording.at || Date.now();
    const t = setInterval(() => setRecSecs(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(t);
  }, [recording.on, recording.at]);

  function sendChat() {
    if (!text.trim()) return;
    const { text: clean, flagged } = cleanText(text);
    if (flagged) setFilterNote('Some words were replaced with *** to keep the chat kind and safe. Personal details (phone, email, links) are never shared here.');
    setTurns((n) => n + 1); setWords((n) => n + clean.split(/\s+/).length);
    send(clean);
    if (coach) {
      const reply = miaReplyFor(clean, prevReply.current, first); prevReply.current = reply;
      setTimeout(() => setChat((c) => [...c, { from: 'Reham', text: reply, at: Date.now() }]), 600);
    }
    setText('');
  }
  async function onShareScreen() {
    setShareNote('');
    if (isSharingScreen) { stopScreenShare(); return; }
    const r = await startScreenShare();
    if (!r.ok) setShareNote(r.message);
  }
  async function onMaterialFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setShareNote('');
    const r = await shareMaterial(f);
    if (!r.ok) setShareNote(r.message);
    else if (r.kind === 'file') setShareNote(`“${f.name}” is shared — everyone can download it. Present the slides live with Share screen, because PowerPoint slides do not render as pages in the browser.`);
    else setShareNote(`“${f.name}” is shared — everyone sees the pages, and you control them.`);
  }
  function onWhiteboard() {
    setShareNote('');
    if (stage?.kind === 'whiteboard') { if (stage.by === 'me' || isHost) broadcastStage(null); return; }
    openWhiteboard();
  }
  function onRecord() {
    if (rec.recording) { rec.stop(); return; }
    const ok = rec.start();
    if (!ok && rec.supported && !rec.supported.ok) setShareNote(rec.supported.note);
  }
  function endCall() {
    if (rec.recording) rec.stop();
    const participation = Math.min(100, turns * 12 + Math.min(40, Math.round(words / 5)));
    setReport({ turns, words, participation, prompt: PROMPTS[promptIdx] });
    leave();
  }

  const stageScreenStream = stage?.kind === 'screen'
    ? (stage.by === 'me' ? myScreen : (screenRemotes.find((r) => r.id === stage.by)?.stream || null))
    : null;
  const iAmStageSharer = stage && ((stage.kind === 'screen' && stage.by === 'me') || (stage.kind === 'material' && material?.owner === 'me') || (stage.kind === 'whiteboard' && stage.by === 'me'));
  const recTime = `${Math.floor(recSecs / 60)}:${String(recSecs % 60).padStart(2, '0')}`;

  if (report) {
    return (
      <div className="card">
        <h2>Your call report (private — only you see this)</h2>
        <p className="muted">Room {code} • You took {report.turns} chat turn{report.turns === 1 ? '' : 's'} and wrote {report.words} words.</p>
        <div className="meter-row"><span className="lbl">Participation</span><div className="meter"><i style={{ width: `${report.participation}%` }} /></div><b>{report.participation}</b></div>
        {coach && <p className="muted">Tip: try the next prompt out loud next time — “{report.prompt}”</p>}
        <p className="small">Pronunciation was not scored in this call — it is only scored from real speech recognition, and is always labelled an estimate, never a fake score.</p>
        <button className="btn" onClick={onLeave}>Back to Live</button>
      </div>
    );
  }
  if (!isHost && admission !== 'admitted') {
    const status = {
      connecting: 'Contacting the host…',
      waiting: 'Waiting for the host to let you in',
      preparing: 'The host approved you. Getting your devices ready…',
      rejected: 'The host declined your request.',
      expired: 'Your request expired.',
      removed: 'The host removed you from this room.',
      unverified: 'Could not verify the host’s approval.',
    }[admission];
    const canRetry = ['expired', 'unverified'].includes(admission) || (admission === 'connecting' && (error || linkStuck || slowConnect));
    return (
      <div className="card">
        <h2>Waiting room · {code}</h2>
        <p className="notice" role="status">{status}</p>
        <p className="muted">Your microphone and camera are not shared while you wait.</p>
        <p className="small">Direct connections only for now. If you cannot connect, try the same Wi-Fi or use another calling app.</p>
        {admission === 'connecting' && error && <p className="small">{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn ghost" onClick={() => { leave(); onLeave(); }}>{['rejected', 'removed', 'expired'].includes(admission) ? 'Back to Live' : 'Leave waiting room'}</button>
          {canRetry && <button className="btn" onClick={() => setAttempt((n) => n + 1)}>Try again</button>}
        </div>
      </div>
    );
  }
  return (
    <div className="card">
      <h2>📞 Live Room: {code} {isHost ? '(you are the host)' : ''}</h2>
      <p className="muted">Real call with real people. Share the code only with friends you trust. {connected ? 'Connected.' : hostLeaseWarning ? 'Checking invite availability…' : isHost ? 'Opening room…' : 'Connecting…'}</p>
      <p className="small">Direct connections only for now. If you cannot connect, try the same Wi-Fi or use another calling app.</p>
      {isHost && connected && (
        <section className="notice" aria-label="Join requests">
          <strong>Waiting room</strong>
          {requests.length === 0 ? <p className="small" role="status">No one is waiting to join.</p> : (
            <>
              <p className="small" role="status">{requests.length} {requests.length === 1 ? 'person is' : 'people are'} waiting. Names are provided by guests. Admit only people you recognize.</p>
              <ul style={{ paddingLeft: 0, marginBottom: 0, listStyle: 'none' }}>
                {requests.map(({ id, name: guest }) => (
                  <li key={id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, margin: '8px 0' }}>
                    <strong style={{ flex: '1 1 90px', minWidth: 0, overflowWrap: 'anywhere' }}>{guest}</strong>
                    <button className="btn btn-sm" disabled={remotes.length >= 3} onClick={() => decideAdmission(id, true)} aria-label={`Admit ${guest}`}>Admit</button>
                    <button className="btn ghost btn-sm" onClick={() => decideAdmission(id, false)} aria-label={`Decline ${guest}`}>Decline</button>
                  </li>
                ))}
              </ul>
              {remotes.length >= 3 && <p className="small">Room is full. You can admit up to three guests.</p>}
            </>
          )}
        </section>
      )}
      {isHost && hostLeaseWarning && !error && (
        <div className="notice" role="status">
          <b>New guests may not be able to join.</b> Keep this tab open while we check the room connection. People already in the call may still be connected.
          <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => setAttempt((a) => a + 1)}>Restart connection</button></div>
          <p className="small">Restarting disconnects everyone. They will need to request to join again.</p>
        </div>
      )}
      {!connected && !error && !hostLeaseWarning && slowConnect && (
        <div className="notice" role="status">
          <b>Still connecting…</b> The call server is reachable but this network is slow. Tap Retry, or check that your friend opened the same code.
          <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry connection</button></div>
        </div>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
          <div style={{ marginTop: 8 }}><button className="btn ghost btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry</button></div>
        </div>
      )}
      {linkStuck && !error && (
        <div className="notice" role="status">
          <b>Cannot reach your friend yet.</b> You are connected to the call server, but the direct link to the room is being blocked by the network. Tap Retry — if it keeps failing, both of you should try another network (mobile data often works).
          <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry connection</button></div>
        </div>
      )}
      {(mediaChecking || mediaIssues.audio || mediaIssues.video || (!micTrack && wantsMic) || (!cameraTrack && wantsCamera)) && (
        <div className="notice" role="status">
          {mediaChecking ? 'Checking your camera and microphone…' : <>
            {!micTrack && wantsMic && <div><b>Microphone:</b> {mediaIssues.audio || 'No live track. Check the device and try again.'}</div>}
            {!cameraTrack && wantsCamera && <div><b>Camera:</b> {mediaIssues.video || 'No live track. Check the device and try again.'}</div>}
            <div className="small">Try enabling the device below to check permission again. This reconnects the call and cannot force a new browser prompt. Stop sharing or recording first.</div>
          </>}
        </div>
      )}
      {recording.on && (
        <div className="error" role="alert" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 18 }}>●</span><b>Recording {recTime}</b>
          <span>{recording.by ? `${recording.by} is recording this call.` : 'This call is being recorded.'} The recording is saved only on {recording.by || 'the host'}&apos;s device as a download — nothing is uploaded. Everyone in the room sees this notice; there is no hidden recording.</span>
        </div>
      )}
      {shareNote && <div className="notice">{shareNote}</div>}
      {rec.recError && <div className="error" role="alert">{rec.recError}</div>}

      {stage && (
        <div style={{ background: '#0b1f1e', borderRadius: 16, padding: 10, marginBottom: 8 }}>
          <p style={{ color: '#fff', margin: '0 0 8px', fontSize: 13.5 }}>
            <b>{stage.kind === 'screen' ? '🖥️ Screen: ' : stage.kind === 'material' ? '📄 Material: ' : '✏️ Whiteboard: '}{stage.name}</b>
            <span className="muted" style={{ color: '#a7f3d0' }}> — shared by {stage.byName || stage.by}</span>
            {iAmStageSharer && stage.kind === 'screen' && <button className="btn danger btn-sm" style={{ marginLeft: 10 }} onClick={stopScreenShare}>Stop sharing</button>}
            {iAmStageSharer && stage.kind === 'whiteboard' && <button className="btn danger btn-sm" style={{ marginLeft: 10 }} onClick={() => broadcastStage(null)}>Close whiteboard</button>}
          </p>
          {stage.kind === 'screen' && (
            stageScreenStream
              ? <VideoTile stream={stageScreenStream} label={stage.by === 'me' ? 'Your screen' : `${stage.byName}'s screen`} mine={stage.by === 'me'} />
              : <p style={{ color: '#fff', textAlign: 'center', padding: 20 }}>Waiting for the shared screen…</p>
          )}
          {stage.kind === 'material' && (
            <div style={{ background: '#fff', borderRadius: 12, padding: 12 }}>
              <MaterialStage material={material} bytes={materialBytes.current} isOwner={material?.owner === 'me'} onPage={setMaterialPage} onStop={stopMaterial} canvasRef={stageCanvasRef} />
            </div>
          )}
          {stage.kind === 'whiteboard' && (
            <div style={{ background: '#fff', borderRadius: 12, padding: 12 }}>
              <Whiteboard strokes={boardStrokes} locked={boardLocked} canDraw={isHost || !boardLocked} isHost={isHost} onStroke={pushStroke} onClear={clearBoard} onLock={setBoardLock} canvasRef={stageCanvasRef} />
            </div>
          )}
        </div>
      )}
      {/* Keep one playback element per participant mounted during layout changes. */}
      <div className={stage ? undefined : 'video-grid'} style={stage ? { display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 } : undefined}>
        <VideoTile stream={local} label="You" initials={initialsOf(name || 'You')} mine small={!!stage} active={activeSpeaker === 'me'} camOff={cameraOff} hand={handRaised} tileMuted={muted} note={mediaChecking ? 'Checking camera…' : !stage ? cameraOff ? 'Camera off' : 'Waiting for camera picture…' : ''} />
        {remotes.map((r) => (
          <div key={r.id} style={stage ? { flex: '0 0 132px' } : undefined}>
            <VideoTile stream={r.stream} label={r.name} small={!!stage} active={activeSpeaker === r.id} camOff={r.camOff} hand={hands[r.id]} tileMuted={r.muted} note={!stage && r.camOff ? 'Camera off' : ''} />
            {!stage && isHost && <button className="btn danger btn-sm" style={{ marginTop: 6 }} onClick={() => remove(r.id)} aria-label={`Remove ${r.name} from the call`}>Remove</button>}
          </div>
        ))}
        {coach && <RehamCoachTile small={!!stage} />}
        {!stage && connected && remotes.length === 0 && <p className="muted">Waiting for friends to join with code <b>{code}</b>…</p>}
      </div>
      {stage && isHost && remotes.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          {remotes.map((r) => <button key={r.id} className="btn danger btn-sm" onClick={() => remove(r.id)}>Remove {r.name}</button>)}
        </div>
      )}

      {coach && <div className="notice" style={{ marginTop: 10 }}><b>Reham (AI coach):</b> {PROMPTS[promptIdx]} <span className="small">— new prompt every 90 seconds, read aloud with short pauses.</span></div>}

      <p className="small" role="status">{mediaChecking ? 'Checking devices…' : `Microphone: ${!micTrack ? wantsMic ? 'unavailable' : 'off' : muted ? 'muted' : micTrack.muted ? 'interrupted' : activeSpeaker === 'me' ? 'sound detected' : 'on'} · Camera: ${!cameraTrack ? wantsCamera ? 'unavailable' : 'off' : cameraOff ? 'off' : cameraTrack.muted ? 'interrupted' : 'on'}`}</p>
      <div className="call-controls">
        <button className="btn ghost" disabled={mediaChecking || (!micTrack && (recording.on || isSharingScreen))} onClick={() => {
          if (micTrack) { setWantsMic(muted); toggleMute(); }
          else { setWantsMic(true); setAttempt((a) => a + 1); }
        }} aria-label={micTrack ? muted ? 'Unmute microphone' : 'Mute microphone' : 'Enable microphone and reconnect'}>{micTrack ? muted ? '🔇 Unmute' : '🎤 Mute' : 'Enable mic and reconnect'}</button>
        <button className="btn ghost" disabled={mediaChecking || (!cameraTrack && (recording.on || isSharingScreen))} onClick={() => {
          if (cameraTrack) { setWantsCamera(cameraOff); toggleCamera(); }
          else { setWantsCamera(true); setAttempt((a) => a + 1); }
        }} aria-label={cameraTrack ? cameraOff ? 'Turn camera on' : 'Turn camera off' : 'Enable camera and reconnect'}>{cameraTrack ? cameraOff ? '📷 Camera on' : '📷 Camera off' : 'Enable camera and reconnect'}</button>
        <button className={`btn ${handRaised ? '' : 'ghost'}`} onClick={toggleHand} aria-label={handRaised ? 'Lower hand' : 'Raise hand'}>{handRaised ? '✋ Lower hand' : '✋ Raise hand'}</button>
        <button className="btn ghost" onClick={onShareScreen} disabled={!screenShareSupported && !isSharingScreen} aria-label="Share screen">
          {isSharingScreen ? '■ Stop sharing' : '🖥️ Share screen'}
        </button>
        <button className="btn ghost" onClick={() => fileRef.current?.click()} aria-label="Share a PDF or PowerPoint">📄 Share material</button>
        <input ref={fileRef} type="file" accept=".pdf,.ppt,.pptx" style={{ display: 'none' }} onChange={onMaterialFile} />
        <button className={`btn ${stage?.kind === 'whiteboard' ? '' : 'ghost'}`} onClick={onWhiteboard} aria-label="Open whiteboard">✏️ Whiteboard</button>
        <button className="btn ghost" onClick={() => setChatOpen((o) => !o)} aria-label="Toggle chat panel">💬 Chat{unread > 0 ? ` (${unread})` : ''}</button>
        <span className="spacer" />
        {isHost && (
          <button className={`btn ${rec.recording ? 'danger' : 'ghost'}`} onClick={onRecord} disabled={recording.on && !rec.recording} aria-label="Record call">
            {rec.recording ? `● Stop recording (${recTime})` : '● Record'}
          </button>
        )}
        <button className="btn danger" onClick={endCall} aria-label="Leave call">Leave call</button>
      </div>
      <p className="small" style={{ marginTop: 8 }}>
        {isIOS
          ? '📱 iPhone Safari cannot share a screen and cannot record — iOS does not allow it. Screen sharing and recording work on desktop or Android Chrome.'
          : 'Screen sharing works best on desktop or Android Chrome. '}
        {!isHost && 'Only the host can record. '}
        {isHost && 'Recording saves a .webm file on your device only — everyone in the room sees a red Recording notice while it runs.'}
        {' '}The active speaker is shown with an orange ring.
      </p>

      <div className={`room-chat${chatOpen ? '' : ' closed'}`}>
        <h3 style={{ marginTop: 14 }}>Call chat</h3>
        {filterNote && <div className="notice">{filterNote}</div>}
        <div className="chat-box" aria-live="polite">
          {chat.map((m, i) => <div key={i} className="chat-msg"><b>{m.from}:</b> {m.text}</div>)}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" style={{ margin: 0 }} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') sendChat(); }} placeholder={coach ? 'Type in English… Reham will reply.' : 'Type a message…'} maxLength={300} aria-label="Chat message" />
          <button className="btn" onClick={sendChat}>Send</button>
        </div>
      </div>
      <p className="small">Best for 2–4 people. iOS Safari needs a tap before audio plays.</p>
    </div>
  );
            }
