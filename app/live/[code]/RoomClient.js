// Client half of /live/[code]: joins the PeerJS room with the code + params
// the invite link carries. A proper lobby comes first: name, a live camera
// preview and a mic level check, so nobody joins with a bad setup. If the
// link has no name (e.g. someone typed the code by hand), the lobby still
// asks for a display name instead of joining anonymously.
'use client';
import { useEffect, useRef, useState } from 'react';
import RealCallRoom from '../../components/RealCallRoom';
import { checkCallDevices, pickLiveTrack, stopCapture, watchCallDevices } from '../../lib/callDevices';

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// Pre-join lobby: live camera preview + mic level meter. The preview
// stream is stopped on unmount (when the person joins), so the room
// hook can open the devices fresh.
function Lobby({ code, name, setName, guestVideo, setGuestVideo, guestAudio, setGuestAudio, onJoin, coach, isHost }) {
  const [preview, setPreview] = useState(null);
  const [issues, setIssues] = useState({});
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [level, setLevel] = useState(0);
  const [meterPaused, setMeterPaused] = useState(false);
  const [, refreshTracks] = useState(0);
  const vref = useRef(null);
  const meterRef = useRef(null);
  const camera = pickLiveTrack(preview, 'video');
  const mic = pickLiveTrack(preview, 'audio');

  useEffect(() => {
    let stream = null; let ctx = null; let raf = 0; let dead = false; let unwatch;
    setBusy(true); setPreview(null); setIssues({}); setLevel(0); setReady(false); setMeterPaused(false);
    checkCallDevices({ audio: guestAudio, video: guestVideo, isCurrent: () => !dead }).then((result) => {
      if (dead || !result) return;
      stream = result.stream;
      setPreview(stream); setIssues(result.issues); setBusy(false);
      unwatch = watchCallDevices(stream, () => refreshTracks((n) => n + 1));
      const track = pickLiveTrack(stream, 'audio');
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!track) return;
      if (!AC) { setMeterPaused(true); return; }
      try {
        ctx = new AC(); meterRef.current = ctx;
        const src = ctx.createMediaStreamSource(new MediaStream([track]));
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        src.connect(an); // Measure only. No connection to a speaker.
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          setMeterPaused(ctx.state !== 'running');
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 3));
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch { setMeterPaused(true); }
    });
    return () => {
      dead = true; cancelAnimationFrame(raf); unwatch?.();
      if (meterRef.current === ctx) meterRef.current = null;
      ctx?.close().catch(() => {}); stopCapture(stream);
    };
  }, [guestAudio, guestVideo, attempt]);

  useEffect(() => {
    const element = vref.current;
    if (!element || !camera || !guestVideo) return undefined;
    element.srcObject = new MediaStream([camera]);
    return () => { element.srcObject = null; };
  }, [camera, guestVideo]);

  const cameraStatus = !guestVideo ? 'Camera off' : busy ? 'Checking camera…' :
    !camera ? issues.video || 'Camera disconnected. Check the device and try again.' :
    camera.muted ? 'Camera interrupted. Check the device and try again.' :
    ready ? 'Camera preview is live.' : 'Camera connected. Waiting for a picture…';
  const micStatus = !guestAudio ? 'Microphone off' : busy ? 'Checking microphone…' :
    !mic ? issues.audio || 'Microphone disconnected. Check the device and try again.' :
    mic.muted ? 'Microphone interrupted. Check the device and try again.' :
    meterPaused ? 'Microphone connected. Tap the button below to check the level.' :
    level > 0.05 ? 'Microphone: sound detected.' : 'Microphone connected. Speak to check the level.';

  return (
    <div className="card">
      <h2>📞 Join the call — room {code}</h2>
      <p className="muted">A real audio/video call with friends (2–4 people){coach ? ', with Reham as an AI coach' : ''}. Check your camera and microphone below before you join — like any real meeting app. In the room you can share your screen, share a PDF or PowerPoint, and draw on a shared whiteboard. The host can record — and if they do, everyone sees a red Recording notice.</p>

      <div className="lobby-check">
        <div className="lobby-preview">
          {camera && guestVideo ? (
            <video ref={vref} autoPlay playsInline muted onPlaying={(e) => setReady(e.currentTarget.videoWidth > 0)} onLoadedData={(e) => { if (!e.currentTarget.paused) setReady(e.currentTarget.videoWidth > 0); }} onEmptied={() => setReady(false)} onPause={() => setReady(false)} style={{ width: '100%', borderRadius: 12, display: 'block', background: '#0b1f1e' }} />
          ) : (
            <div className="video-placeholder" style={{ minHeight: 160, borderRadius: 12 }}>
              <div className="initials">{(name.trim()[0] || '?').toUpperCase()}</div>
            </div>
          )}
          <p className="small" role="status"><b>Camera:</b> {cameraStatus}</p>
          {camera && guestVideo && !camera.muted && !ready && <button className="btn ghost btn-sm" onClick={() => vref.current?.play().catch(() => {})}>Play camera preview</button>}
        </div>
        <div className="lobby-mic">
          <span className="lbl">Mic check: say “hello”</span>
          <div className="meter" aria-label="Microphone level"><i style={{ width: `${mic && !mic.muted && guestAudio ? Math.round(level * 100) : 0}%` }} /></div>
          <p className="small" role="status">{micStatus}</p>
          {meterPaused && meterRef.current && <button className="btn ghost btn-sm" onClick={() => meterRef.current?.resume().catch(() => {})}>Start mic level check</button>}
          <p className="small">Your test stays on this device. Your browser may remember permission and not show a prompt again.</p>
        </div>
      </div>

      <label htmlFor="lobby-name">Your name (shown to friends)</label>
      <input id="lobby-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={40} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button className={`btn ${guestVideo ? '' : 'ghost'} btn-sm`} aria-pressed={guestVideo} onClick={() => setGuestVideo((v) => !v)}>{guestVideo ? 'Turn camera off' : 'Turn camera on'}</button>
        <button className={`btn ${guestVideo ? 'ghost' : ''} btn-sm`} onClick={() => { setGuestVideo(false); setGuestAudio(true); }}>Audio only</button>
        <button className="btn ghost btn-sm" aria-pressed={guestAudio} onClick={() => setGuestAudio((v) => !v)}>{guestAudio ? 'Turn microphone off' : 'Turn microphone on'}</button>
        <button className="btn ghost btn-sm" disabled={busy || (!guestAudio && !guestVideo)} onClick={() => setAttempt((n) => n + 1)}>Check devices again</button>
        <button className="btn" disabled={!name.trim()} onClick={onJoin}>{isHost ? 'Start the room →' : 'Request to join →'}</button>
      </div>
      <p className="small">Under 13? Only join rooms created by a parent or teacher-approved account.{coach ? ' Reham in the room is an AI coach — her tile says so.' : ''}</p>
    </div>
  );
}

export default function RoomClient({ code, initialName, isHost, video, coach = false }) {
  const [name, setName] = useState(initialName || '');
  const [joined, setJoined] = useState(false);
  const [guestVideo, setGuestVideo] = useState(video);
  const [guestAudio, setGuestAudio] = useState(true);

  if (!CODE_RE.test(code)) {
    return (
      <div className="card">
        <h2>Room not found</h2>
        <p className="muted">“{code || '—'}” doesn’t look like a valid 6-letter room code. Check the invite link and try again, or create your own room.</p>
        <a className="btn" style={{ textDecoration: 'none' }} href="/">Back to Home — create a room</a>
      </div>
    );
  }

  if (!joined) {
    return (
      <Lobby
        code={code}
        name={name}
        setName={setName}
        guestVideo={guestVideo}
        setGuestVideo={setGuestVideo}
        guestAudio={guestAudio}
        setGuestAudio={setGuestAudio}
        onJoin={() => setJoined(true)}
        coach={coach}
        isHost={isHost}
      />
    );
  }

  return (
    <RealCallRoom
      code={code}
      name={name.trim() || 'Student'}
      isHost={isHost}
      video={guestVideo}
      audio={guestAudio}
      coach={coach}
      onLeave={() => { window.location.href = '/'; }}
    />
  );
            }
