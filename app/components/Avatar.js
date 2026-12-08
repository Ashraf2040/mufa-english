'use client';
// Reham — the coach avatar — is now the owner's real photo
// (/public/avatars/brand512.png, circular with the teal brand ring).
// While Reham speaks (the 'mufa-mia-speaking' event from lib/speech.js)
// the ring gently pulses. The old cartoon SVG is gone everywhere this
// component is used: loading screen, auth screen fallbacks, Lite mode,
// weak-device fallback for the 3D avatar, and the reset page.
import { useEffect, useState } from 'react';

// Subscribes to the global speaking signal so any photo avatar can pulse
// while its person is talking. Returns true while speech is playing.
export function useIsSpeaking() {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    const h = (e) => setSpeaking(!!(e.detail && e.detail.speaking));
    window.addEventListener('mufa-mia-speaking', h);
    return () => window.removeEventListener('mufa-mia-speaking', h);
  }, []);
  return speaking;
}

export function MiaAvatar({ size = 96 }) {
  const speaking = useIsSpeaking();
  return (
    <img
      src="/avatars/brand512.png"
      width={size}
      height={size}
      alt="Reham, your English coach"
      className={`photo-avatar${speaking ? ' speaking' : ''}`}
      style={{ width: size, height: size }}
    />
  );
}

// Office interview scene: Ms. Carter (HR interviewer) uses the owner's
// real photo (/public/avatars/brand512.png), per his instruction — the
// on-screen name stays "Ms. Carter". The desk, the room sign and the
// candidate seat are kept; the candidate seat is labelled with the
// learner's first name when known.
export function InterviewScene({ candidateName = 'You' }) {
  return (
    <div className="scene" role="img" aria-label="Interview office scene: Ms. Carter sits opposite you at a desk">
      <svg width="100%" height="150" viewBox="0 0 320 150" style={{ maxWidth: 420 }}>
        <defs>
          <clipPath id="carter-clip"><circle cx="105" cy="86" r="17" /></clipPath>
        </defs>
        <rect x="10" y="10" width="300" height="130" rx="12" fill="#f0fdfa" />
        <rect x="30" y="24" width="70" height="50" rx="6" fill="#bae6fd" />
        <rect x="36" y="30" width="58" height="8" rx="4" fill="#fff" />
        <rect x="36" y="42" width="40" height="6" rx="3" fill="#fff" />
        <rect x="36" y="52" width="48" height="6" rx="3" fill="#fff" />
        <text x="200" y="34" fontSize="9.5" fill="#0f766e" fontWeight="700" textLength="104" lengthAdjust="spacingAndGlyphs">INTERNATIONAL SCHOOL</text>
        <text x="200" y="50" fontSize="9.5" fill="#64748b" textLength="104" lengthAdjust="spacingAndGlyphs">Teacher Interview</text>
        <text x="200" y="66" fontSize="9.5" fill="#64748b" textLength="104" lengthAdjust="spacingAndGlyphs">Room 3 — Ms. Carter, HR</text>
        {/* desk */}
        <rect x="60" y="104" width="200" height="10" rx="4" fill="#a16207" />
        <rect x="70" y="114" width="10" height="20" fill="#92400e" />
        <rect x="240" y="114" width="10" height="20" fill="#92400e" />
        {/* Ms. Carter (left) — real photo, clipped in a circle over her
            blazer, with the teal brand ring */}
        <path d="M84 104 Q88 96 105 96 Q122 96 126 104 Z" fill="#0f766e" />
        <circle cx="105" cy="86" r="18.5" fill="#ccfbf1" />
        <image href="/avatars/brand512.png" x="88" y="69" width="34" height="34" clipPath="url(#carter-clip)" preserveAspectRatio="xMidYMid slice" />
        <circle cx="105" cy="86" r="17" fill="none" stroke="#0f766e" strokeWidth="2" />
        <text x="105" y="126" fontSize="9" fill="#0f766e" fontWeight="700" textAnchor="middle">Ms. Carter</text>
        {/* candidate (right) */}
        <circle cx="215" cy="86" r="14" fill="#fcd9b8" />
        <path d="M201 84 Q200 68 215 68 Q230 68 229 84 Q226 76 215 75 Q204 76 201 84 Z" fill="#334155" />
        <path d="M196 104 Q198 90 215 90 Q232 90 234 104 Z" fill="#fb7185" />
        <circle cx="209" cy="85" r="1.6" fill="#134e4a" /><circle cx="221" cy="85" r="1.6" fill="#134e4a" />
        <path d="M210 91 Q215 94 220 91" stroke="#be123c" strokeWidth="1.4" fill="none" />
        <text x="215" y="126" fontSize="9" fill="#be123c" fontWeight="700" textAnchor="middle">{candidateName}</text>
        {/* papers on desk */}
        <rect x="140" y="96" width="40" height="8" rx="2" fill="#fff" stroke="#cbd5e1" />
      </svg>
      <div className="small">Ms. Carter, HR interviewer — in her teal blazer — sits opposite you. Take a breath, smile, and answer in full sentences.</div>
    </div>
  );
}
