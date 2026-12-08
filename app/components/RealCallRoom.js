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
import { useCallRoom, TURN_CONFIGURED } from '../lib/useCallRoom';
import { useCallRecorder } from '../lib/useCallRecorder';
import { cleanText } from '../lib/safety';
import { newRoomCode } from '../lib/safety';
import { miaReplyFor } from '../lib/mia';
import { firstName } from '../lib/personalize';
import Whiteboard from './Whiteboard';
import MaterialStage from './MaterialStage';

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

export function VideoTile({ stream, label, mine, active, small, note }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current && stream) ref.current.srcObject = stream; }, [stream]);
  return (
    <figure style={{ position: 'relative', borderRadius: small ? 10 : 16, overflow: 'hidden', background: stream ? '#0b1f1e' : '#f0fdfa', margin: 0, minHeight: small ? 72 : 140, flex: small ? '0 0 132px' : undefined, outline: active ? '3px solid #f59e0b' : '3px solid transparent', outlineOffset: 1 }}>
      {stream ? (
        <video ref={ref} autoPlay playsInline muted={mine} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        <div className="video-placeholder" aria-label={`${label} — camera off`}>
          <div className="initials">{initialsOf(label)}</div>
          {note && <div className="vp-note">{note}</div>}
        </div>
      )}
      <figcaption style={{ position: 'absolute', left: 6, bottom: 6, color: '#fff', background: '#0f766ecc', padding: '2px 8px', borderRadius: 999, fontSize: small ? 11 : 12 }}>{label}{active ? ' 🎙️' : ''}</figcaption>
    </figure>
  );
}

export function CreateRoomCard({ userName }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState(userName || '');
  const [video, setVideo] = useState(true);
  const [copied, setCopied] = useState(false);
  const [under13, setUnder13] = useState(false);
  function make() { setCode(newRoomCode()); setCopied(false); }
  const link = code ? `${typeof window !== 'undefined' ? window.location.origin : ''}/live/${code}?name=${encodeURIComponent(name || 'Student')}` : '';
  return (
    <div className="card">
      <h2>📞 Real Call Room — call a friend</h2>
      <p className="muted">A real audio/video call between real people (2–4 friends), with Reham as facilitator. <b>Best for 2–4 people.</b> In the room you can share your screen, share a PDF or PowerPoint, draw on a shared whiteboard, and the host can record the call to their device. {TURN_CONFIGURED ? 'A TURN relay is configured, so strict networks can connect too.' : 'Some networks need a TURN server, which is not set up yet — if a friend cannot connect, try another network.'} iOS Safari: tap the page once before audio plays. Screen sharing and recording do not work on iPhone Safari — use desktop or Android Chrome for those.</p>
      <label>Your name (shown to friends)</label>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}><input type="checkbox" checked={under13} onChange={(e) => setUnder13(e.target.checked)} /> I am under 13 — my parent or teacher approved this call</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        <button className="btn" onClick={make} disabled={under13 === false && false}>Create a room code</button>
        <button className={`btn ${video ? '' : 'ghost'} btn-sm`} onClick={() => setVideo(true)}>Video on</button>
        <button className={`btn ${video ? 'ghost' : ''} btn-sm`} onClick={() => setVideo(false)}>Audio only</button>
      </div>
      {under13 === false && <p className="small">Under 13? Only join rooms created by a parent or teacher-approved account — tick the box above to confirm a parent or teacher approved this call.</p>}
      {code && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 30, fontWeight: 900, letterSpacing: 4, textAlign: 'center', margin: '6px 0' }}>{code}</p>
          <p className="small center">Share this code only with friends you trust.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-sm" onClick={() => { navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => setCopied(true)); }}>Copy invite link</button>
            <a className="btn soft btn-sm" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(`Join my MUFA English call! Room code ${code}: ${link}`)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <a className="btn btn-sm" style={{ textDecoration: 'none' }} href={`/live/${code}?host=1&name=${encodeURIComponent(name || 'Student')}&video=${video ? '1' : '0'}`}>Start as host →</a>
          </div>
          {copied && <p className="success">Invite link copied!</p>}
        </div>
      )}
    </div>
  );
}

export default function RealCallRoom({ code, name, isHost, video, onLeave }) {
  const first = firstName({ name });
  const [attempt, setAttempt] = useState(0);
  const room = useCallRoom(code, name, { video, isHost, attempt });
  const { local, remotes, chat, setChat, error, muted, connected, send, toggleMute, remove, leave, mediaDenied, turnConfigured } = room;
  // Honest connecting state: if the peer has not connected after 10s,
  // say why (TURN) and offer a Retry instead of spinning forever.
  const [slowConnect, setSlowConnect] = useState(false);
  useEffect(() => {
    setSlowConnect(false);
    if (connected || error) return undefined;
    const t = setTimeout(() => setSlowConnect(true), 10000);
    return () => clearTimeout(t);
  }, [connected, error, attempt]);
  const { screenRemotes, myScreen, isSharingScreen, startScreenShare, stopScreenShare, screenShareSupported, isIOS,
    stage, broadcastStage, material, materialBytes, shareMaterial, setMaterialPage, stopMaterial,
    boardStrokes, boardLocked, pushStroke, clearBoard, setBoardLock, openWhiteboard,
    recording, broadcastRecording, activeSpeaker } = room;
  const [text, setText] = useState('');
  const [promptIdx, setPromptIdx] = useState(0);
  const [turns, setTurns] = useState(0);
  const [words, setWords] = useState(0);
  const [report, setReport] = useState(null);
  const prevReply = useRef('');
  const [filterNote, setFilterNote] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [recSecs, setRecSecs] = useState(0);
  const fileRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const rec = useCallRecorder({ local, remotes, screenRemotes, myScreen, stage, stageCanvasRef, roomCode: code, onStateChange: (on) => broadcastRecording(on) });

  useEffect(() => {
    const t = setInterval(() => setPromptIdx((i) => (i + 1) % PROMPTS.length), 90000);
    return () => clearInterval(t);
  }, []);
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
    const reply = miaReplyFor(clean, prevReply.current, first); prevReply.current = reply;
    setTimeout(() => setChat((c) => [...c, { from: 'Reham', text: reply, at: Date.now() }]), 600);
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
        <p className="muted">Tip: try the next prompt out loud next time — “{report.prompt}”</p>
        <p className="small">Pronunciation was not scored in this call — it is only scored from real speech recognition, and is always labelled an estimate, never a fake score.</p>
        <button className="btn" onClick={onLeave}>Back to Live</button>
      </div>
    );
  }
  return (
    <div className="card">
      <h2>📞 Live Room: {code} {isHost ? '(you are the host)' : ''}</h2>
      <p className="muted">Real call with real people. Share the code only with friends you trust. {connected ? 'Connected.' : 'Connecting…'}</p>
      {!connected && !error && slowConnect && (
        <div className="notice" role="status">
          <b>Still connecting…</b> {turnConfigured
            ? 'The call server is reachable but this network is slow. Tap Retry, or check that your friend opened the same code.'
            : 'Some networks need a TURN relay server, which is not set up yet. If this keeps spinning, try another network (for example mobile data).'}
          <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry connection</button></div>
        </div>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
          <div style={{ marginTop: 8 }}><button className="btn ghost btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry</button></div>
        </div>
      )}
      {mediaDenied && !error && (
        <div className="notice" role="status">
          <b>You joined with chat only</b> — your camera/microphone is off or blocked. You can watch, listen and type. Allow the camera/microphone in your browser, then tap Retry to join with video.
          <div style={{ marginTop: 8 }}><button className="btn btn-sm" onClick={() => setAttempt((a) => a + 1)}>↻ Retry with camera</button></div>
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

      {stage ? (
        <div>
          <div style={{ background: '#0b1f1e', borderRadius: 16, padding: 10, marginBottom: 8 }}>
            <p style={{ color: '#fff', margin: '0 0 8px', fontSize: 13.5 }}>
              <b>{stage.kind === 'screen' ? '🖥️ Screen: ' : stage.kind === 'material' ? '📄 Material: ' : '✏️ Whiteboard: '}{stage.name}</b>
              <span className="muted" style={{ color: '#a7f3d0' }}> — shared by {stage.byName || stage.by}</span>
              {iAmStageSharer && stage.kind === 'screen' && <button className="btn danger btn-sm" style={{ marginLeft: 10 }} onClick={stopScreenShare}>Stop sharing</button>}
              {iAmStageSharer && stage.kind === 'whiteboard' && <button className="btn danger btn-sm" style={{ marginLeft: 10 }} onClick={() => broadcastStage(null)}>Close whiteboard</button>}
            </p>
            {stage.kind === 'screen' && (
              stageScreenStream
                ? <VideoTile stream={stageScreenStream} label={stage.by === 'me' ? 'Your screen' : `${stage.byName}'s screen`} />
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
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            <VideoTile stream={local} label="You" mine small active={activeSpeaker === 'me'} note={local ? '' : (mediaDenied ? 'Camera off' : 'Starting…')} />
            {remotes.map((r) => <VideoTile key={r.id} stream={r.stream} label={r.name} small active={activeSpeaker === r.id} />)}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
          <VideoTile stream={local} label="You" mine active={activeSpeaker === 'me'} note={local ? '' : (mediaDenied ? 'Camera off — you are in chat-only mode' : 'Starting your camera…')} />
          {remotes.map((r) => (
            <div key={r.id}>
              <VideoTile stream={r.stream} label={r.name} active={activeSpeaker === r.id} />
              {isHost && <button className="btn danger btn-sm" style={{ marginTop: 6 }} onClick={() => remove(r.id)}>Remove</button>}
            </div>
          ))}
          {remotes.length === 0 && <p className="muted">Waiting for friends to join with code <b>{code}</b>…</p>}
        </div>
      )}
      {stage && isHost && remotes.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          {remotes.map((r) => <button key={r.id} className="btn danger btn-sm" onClick={() => remove(r.id)}>Remove {r.name}</button>)}
        </div>
      )}

      <div className="notice" style={{ marginTop: 10 }}><b>Reham (facilitator):</b> {PROMPTS[promptIdx]} <span className="small">— new prompt every 90 seconds.</span></div>

      <div className="call-controls">
        <button className="btn ghost" onClick={toggleMute}>{muted ? '🔇 Unmute' : '🎤 Mute'}</button>
        <button className="btn ghost" onClick={onShareScreen} disabled={!screenShareSupported && !isSharingScreen}>
          {isSharingScreen ? '■ Stop sharing' : '🖥️ Share screen'}
        </button>
        <button className="btn ghost" onClick={() => fileRef.current?.click()}>📄 Share material</button>
        <input ref={fileRef} type="file" accept=".pdf,.ppt,.pptx" style={{ display: 'none' }} onChange={onMaterialFile} />
        <button className={`btn ${stage?.kind === 'whiteboard' ? '' : 'ghost'}`} onClick={onWhiteboard}>✏️ Whiteboard</button>
        <span className="spacer" />
        {isHost && (
          <button className={`btn ${rec.recording ? 'danger' : 'ghost'}`} onClick={onRecord} disabled={recording.on && !rec.recording}>
            {rec.recording ? `● Stop recording (${recTime})` : '● Record'}
          </button>
        )}
        <button className="btn danger" onClick={endCall}>Leave call</button>
      </div>
      <p className="small" style={{ marginTop: 8 }}>
        {isIOS
          ? '📱 iPhone Safari cannot share a screen and cannot record — iOS does not allow it. Screen sharing and recording work on desktop or Android Chrome.'
          : 'Screen sharing works best on desktop or Android Chrome. '}
        {!isHost && 'Only the host can record. '}
        {isHost && 'Recording saves a .webm file on your device only — everyone in the room sees a red Recording notice while it runs.'}
        {' '}The active speaker is shown with an orange ring.
      </p>

      <h3 style={{ marginTop: 14 }}>Call chat</h3>
      {filterNote && <div className="notice">{filterNote}</div>}
      <div className="chat-box" aria-live="polite">
        {chat.map((m, i) => <div key={i} className="chat-msg"><b>{m.from}:</b> {m.text}</div>)}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input className="input" style={{ margin: 0 }} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') sendChat(); }} placeholder="Type in English… Reham will reply." maxLength={300} />
        <button className="btn" onClick={sendChat}>Send</button>
      </div>
      <p className="small">Best for 2–4 people. {turnConfigured ? 'A TURN relay is configured for strict networks.' : 'Some networks need a TURN relay (not set up yet).'} iOS Safari needs a tap before audio plays.</p>
    </div>
  );
}
