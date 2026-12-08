// Client half of /live/[code]: joins the PeerJS room with the code + params
// the invite link carries. If the link has no name (e.g. someone typed the
// code by hand), ask for a display name first instead of joining anonymously.
'use client';
import { useState } from 'react';
import RealCallRoom from '../../components/RealCallRoom';

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

export default function RoomClient({ code, initialName, isHost, video }) {
  const [name, setName] = useState(initialName || '');
  const [joined, setJoined] = useState(Boolean(initialName));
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
      <div className="card">
        <h2>📞 Join the call — room {code}</h2>
        <p className="muted">A real audio/video call with friends (2–4 people), with Reham as facilitator. In the room you can share your screen, share a PDF or PowerPoint, and draw on a shared whiteboard. The host can record — and if they do, everyone sees a red Recording notice.</p>
        <label>Your name (shown to friends)</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={40} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button className={`btn ${guestVideo ? '' : 'ghost'} btn-sm`} onClick={() => setGuestVideo(true)}>Video on</button>
          <button className={`btn ${guestVideo ? 'ghost' : ''} btn-sm`} onClick={() => setGuestVideo(false)}>Audio only</button>
          <button className="btn" disabled={!name.trim()} onClick={() => setJoined(true)}>Join the call →</button>
        </div>
        <p className="small">Under 13? Only join rooms created by a parent or teacher-approved account.</p>
      </div>
    );
  }

  return (
    <RealCallRoom
      code={code}
      name={name.trim() || 'Student'}
      isHost={isHost}
      video={guestVideo}
      onLeave={() => { window.location.href = '/'; }}
    />
  );
}
