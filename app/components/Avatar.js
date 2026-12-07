// Reham — the lady-tutor avatar coach. Pure SVG/CSS illustration,
// warm premium look: teal + coral. Pretty American/English lady with
// flowing honey-blonde hair, clearly uncovered (no head covering).
export function MiaAvatar({ size = 96 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Reham, your English coach">
      <circle cx="60" cy="60" r="58" fill="#ccfbf1" />
      <circle cx="60" cy="60" r="58" fill="none" stroke="#0f766e" strokeWidth="2" />
      {/* flowing hair: frames the face and falls past the shoulders */}
      <path d="M28 62 Q26 22 60 20 Q94 22 92 62 Q90 44 78 38 Q84 58 80 66 Q82 40 60 36 Q38 40 40 66 Q36 58 42 38 Q30 44 28 62 Z" fill="#c99a4b" />
      <path d="M32 58 Q28 78 32 97 Q38 97 38 76 Q40 62 36 56 Z" fill="#c99a4b" />
      <path d="M88 58 Q92 78 88 97 Q82 97 82 76 Q80 62 84 56 Z" fill="#c99a4b" />
      <path d="M74 30 Q82 50 78 70" stroke="#e3b96f" strokeWidth="2.5" fill="none" opacity="0.8" strokeLinecap="round" />
      {/* face */}
      <ellipse cx="60" cy="58" rx="22" ry="25" fill="#fde68a" />
      {/* eyes */}
      <circle cx="51" cy="56" r="3" fill="#134e4a" />
      <circle cx="69" cy="56" r="3" fill="#134e4a" />
      <path d="M46 50 Q51 47 56 50" stroke="#8a5a2b" strokeWidth="1.6" fill="none" />
      <path d="M64 50 Q69 47 74 50" stroke="#8a5a2b" strokeWidth="1.6" fill="none" />
      {/* cheeks + smile */}
      <circle cx="46" cy="64" r="4" fill="#fb7185" opacity="0.55" />
      <circle cx="74" cy="64" r="4" fill="#fb7185" opacity="0.55" />
      <path d="M52 66 Q60 73 68 66" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* body / teal blazer */}
      <path d="M28 118 Q30 88 60 86 Q90 88 92 118 Z" fill="#0f766e" />
      <path d="M52 88 L60 100 L68 88 L60 86 Z" fill="#fff" />
      <circle cx="60" cy="104" r="3" fill="#fb7185" />
      {/* coral earrings */}
      <circle cx="38" cy="70" r="2.6" fill="#fb7185" />
      <circle cx="82" cy="70" r="2.6" fill="#fb7185" />
    </svg>
  );
}

// Office interview scene: Ms. Carter (HR interviewer, ORIGINAL look —
// grey-brown hair tied back in a bun, glasses, teal blazer) sitting
// opposite the candidate, across a desk. The candidate
// seat is labelled with the learner's first name when known.
export function InterviewScene({ candidateName = 'You' }) {
  return (
    <div className="scene" role="img" aria-label="Interview office scene: Ms. Carter sits opposite you at a desk">
      <svg width="100%" height="150" viewBox="0 0 320 150" style={{ maxWidth: 420 }}>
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
        {/* Ms. Carter (left, hair tied back in a bun, glasses, teal
            blazer) — adult proportions: smaller head, thin glasses,
            subtle smile */}
        <circle cx="105" cy="88" r="11.5" fill="#fde68a" />
        {/* tied-back hair: cap + bun at the back, clearly uncovered */}
        <path d="M93.5 88 Q92 70 105 69 Q118 70 116.5 88 Q114.5 78 105 76.5 Q95.5 78 93.5 88 Z" fill="#6e5b4c" />
        <circle cx="105" cy="70" r="5" fill="#6e5b4c" />
        <path d="M88 104 Q90 93 105 93 Q120 93 122 104 Z" fill="#0f766e" />
        <circle cx="100" cy="87" r="1.3" fill="#134e4a" /><circle cx="110" cy="87" r="1.3" fill="#134e4a" />
        {/* glasses — thin */}
        <circle cx="100" cy="87" r="3" fill="none" stroke="#475569" strokeWidth="0.8" />
        <circle cx="110" cy="87" r="3" fill="none" stroke="#475569" strokeWidth="0.8" />
        <path d="M103 87 L107 87" stroke="#475569" strokeWidth="0.8" />
        <path d="M101 92.5 Q105 95 109 92.5" stroke="#8a5a63" strokeWidth="1.1" fill="none" />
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
