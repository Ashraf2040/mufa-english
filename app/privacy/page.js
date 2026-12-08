export const metadata = { title: 'Privacy & Terms — MUFA English' };
export default function Privacy() {
  const h = { color: '#0f766e', marginTop: 22 };
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '24px 16px', lineHeight: 1.6 }}>
      <h1>Privacy &amp; Terms</h1>
      <p>MUFA English is an English-learning app. This page explains, in plain words, what we keep and why. Last updated: December 2026.</p>
      <h2 style={h}>What we store</h2>
      <p>Your name, email, a salted password hash (never the password), your lessons, scores, XP, streak, certificates, saved interviews, and the group messages you post. Passwords are never readable by anyone, including administrators.</p>
      <h2 style={h}>What we do not store</h2>
      <p>Your camera picture is shown only on your own device and is never recorded or uploaded. Voice recordings in the interview are kept on your device only. The microphone is used by your browser for speech recognition; we do not keep audio.</p>
      <h2 style={h}>Who can see your progress</h2>
      <p>You always can. If you join a group or team, the group creator (team manager) can see your lessons, scores and XP, never your chats or private details beyond your name and email. Administrators can see account and progress summaries, never group chats.</p>
      <h2 style={h}>Retention and deletion</h2>
      <p>We keep your data while your account exists. You can delete your account at any time from the app; this removes your account, progress and sessions. Group messages you posted may remain in the group until the group is deleted.</p>
      <h2 style={h}>Terms</h2>
      <p>Use the app kindly and lawfully. Scores are practice feedback, not an official language certification. The service is provided as is, with no guarantee of uninterrupted availability.</p>
      <p style={{ color: '#64748b', fontSize: 13 }}>This is a plain-language notice, not legal advice. A company deploying the app should have its own counsel review it.</p>
    </main>
  );
}
