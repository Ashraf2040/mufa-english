// Client half of /live/[code]: joins the PeerJS room with the code + params
// the invite link carries. A proper lobby comes first: name, a live camera
// preview and a mic level check, so nobody joins with a bad setup. If the
// link has no name (e.g. someone typed the code by hand), the lobby still
// asks for a display name instead of joining anonymously.
'use client';
import { useEffect, useRef, useState } from 'react';
import RealCallRoom from '../../components/RealCallRoom';

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// Pre-join lobby: live camera preview + mic level meter. The preview
// stream is stopped on unmount (when the person joins), so the room
// hook can open the devices fresh.
function Lobby({ code, name, setName, guestVideo, setGuestVideo, onJoin, coach }) {
  const [preview, setPreview] = useState(null);
  const [denied, setDenied] = useState(false);
  const [level, setLevel] = useState(0);
  const vref = useRef(null);

  useEffect(() => {
    let stream = null; let ctx = null; let raf = 0; let dead = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
          video: guestVideo ? { width: 480, height: 360 } : false,
        });
        if (dead) { stream.getTracks().forEach((t) => t.stop()); return; }
        setPreview(stream);
        setDenied(false);
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          ctx = new AC();
          const src = ctx.createMediaStreamSource(stream);
          const an = ctx.createAnalyser();
          an.fftSize = 512;
          src.connect(an);
          const buf = new Uint8Array(an.frequencyBinCount);
          const tick = () => {
            an.getByteTimeDomainData(buf);
            let s = 0;
            for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
            setLevel(Math.min(1, Math.sqrt(s / buf.length) * 3));
            raf = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch (e) {
        setDenied(true);
      }
    })();
    return () => { dead = true; cancelAnimationFrame(raf); try { ctx?.close(); } catch (e) {} stream?.getTracks().forEach((t) => t.stop()); };
  }, [guestVideo]);

  useEffect(() => {
    const element = vref.current;
    if (!element || !preview || !guestVideo) return undefined;
    // The mic meter uses the full capture, but the camera preview does not.
    element.srcObject = new MediaStream(preview.getVideoTracks());
    return () => { element.srcObject = null; };
  }, [preview, guestVideo]);

  return (
    <div className="card">
      <h2>📞 Join the call — room {code}</h2>
      <p className="muted">A real audio/video call with friends (2–4 people){coach ? ', with Reham as an AI coach' : ''}. Check your camera and microphone below before you join — like any real meeting app. In the room you can share your screen, share a PDF or PowerPoint, and draw on a shared whiteboard. The host can record — and if they do, everyone sees a red Recording notice.</p>

      <div className="lobby-check">
        <div className="lobby-preview">
          {preview && guestVideo ? (
            <video ref={vref} autoPlay playsInline muted style={{ width: '100%', borderRadius: 12, display: 'block', background: '#0b1f1e' }} />
          ) : (
            <div className="video-placeholder" style={{ minHeight: 160, borderRadius: 12 }}>
              <div className="initials">{(name.trim()[0] || '?').toUpperCase()}</div>
              <div className="vp-note">{denied ? 'Camera/mic blocked' : guestVideo ? 'Starting camera…' : 'Audio only'}</div>
            </div>
          )}
        </div>
        <div className="lobby-mic">
          <span className="lbl">Mic check — say “hello”</span>
          <div className="meter" aria-label="Microphone level"><i style={{ width: `${Math.round(level * 100)}%` }} /></div>
          {denied ? (
            <p className="small">Camera/microphone are blocked. You can still join and use chat, then allow access in your browser and tap Retry in the room.</p>
          ) : (
            <p className="small">{level > 0.05 ? 'Your microphone works.' : 'No sound detected yet — check your microphone if the bar stays flat.'}</p>
          )}
        </div>
      </div>

      <label htmlFor="lobby-name">Your name (shown to friends)</label>
      <input id="lobby-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={40} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button className={`btn ${guestVideo ? '' : 'ghost'} btn-sm`} onClick={() => setGuestVideo(true)}>Video on</button>
        <button className={`btn ${guestVideo ? 'ghost' : ''} btn-sm`} onClick={() => setGuestVideo(false)}>Audio only</button>
        <button className="btn" disabled={!name.trim()} onClick={onJoin}>Join the call →</button>
      </div>
      <p className="small">Under 13? Only join rooms created by a parent or teacher-approved account.{coach ? ' Reham in the room is an AI coach — her tile says so.' : ''}</p>
    </div>
  );
}

export default function RoomClient({ code, initialName, isHost, video, coach = false }) {
  const [name, setName] = useState(initialName || '');
  const [joined, setJoined] = useState(false);
  const [guestVideo, setGuestVideo] = useState(video);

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
        onJoin={() => setJoined(true)}
        coach={coach}
      />
    );
  }

  return (
    <RealCallRoom
      code={code}
      name={name.trim() || 'Student'}
      isHost={isHost}
      video={guestVideo}
      coach={coach}
      onLeave={() => { window.location.href = '/'; }}
    />
  );
}
