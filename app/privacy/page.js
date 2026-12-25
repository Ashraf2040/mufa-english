export const metadata = { title: 'Privacy & Terms — MUFA English' };
export default function Privacy() {
  const h = { color: '#0f766e', marginTop: 22 };
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '24px 16px', lineHeight: 1.6 }}>
      <h1>Privacy &amp; Terms</h1>
      <p>MUFA English is an English-learning app. This page explains, in plain words, what we keep and why. Last updated: December 2026.</p>
      <h2 style={h}>What we store</h2>
      <p>Your name, email, a salted password hash (never the password), your lessons, scores, XP, streak, certificates, saved interviews, and the group messages you post. Passwords are never readable by anyone, including administrators.</p>
      <h2 style={h}>Individual practice with Reham</h2>
      <p>If you turn on the camera in a one-to-one session with Reham, MUFA uses it only for your own preview. MUFA does not send, upload, or record that camera feed. Voice recordings you make for playback in Interview Practice or IELTS Speaking stay on your device for that session. Some exercises use your browser's speech recognition. Depending on the browser, its speech service may process your audio. Your recognised words may be saved with your answers or progress when the activity is saved.</p>
      <h2 style={h}>Real Call Room</h2>
      <p>In a Real Call Room with other people, your microphone audio and camera video can be shared with participants after the host admits you and you join, if you have allowed access and the devices are on. Anything you share in the room, including a screen, file, whiteboard, or room chat message, is shared with the other participants. MUFA does not save the room's live media or recordings to your MUFA account.</p>
      <p>A waiting guest’s display name is shown to the host. A short-lived room record links the code to the host’s account and temporary connection details. Room codes expire after 12 hours; expired records are removed when new rooms are created. The room record does not contain the guest’s name, call audio, camera video, or room chat.</p>
      <p>On supported browsers, the host can record the call. A recording can include participants' audio and video and what's shown on the shared stage. MUFA displays a Recording notice in the room and saves the file on the host's device, not to MUFA's servers. Joining a call or granting camera or microphone access is not agreement to be recorded. Ask everyone before recording and wait for their agreement.</p>
      <h2 style={h}>Children and recorded activities</h2>
      <p>If you are a child, check with a parent or guardian before joining a call, sharing anything, or recording an answer. A parent, guardian or teacher should supervise these activities when appropriate. MUFA does not verify a parent or guardian’s approval. A recording notice does not mean that participants have agreed to be recorded.</p>
      <h2 style={h}>Who can see your progress</h2>
      <p>You always can. If you join a group or team, the group creator (team manager) can see your name, email, lessons, scores and XP. Messages you post in a group are visible to its members, including the group creator. Group reports may include the message being reported. MUFA administrators can see account and progress summaries; that access does not give them general access to group chats.</p>
      <h2 style={h}>Retention and deletion</h2>
      <p>We keep your account data while your account exists. MUFA does not currently offer a self-service account deletion button. An administrator can remove your account, progress, and login sessions. Group messages you posted may remain in the group after account deletion. Deleting your MUFA account does not delete files that other people have saved on their devices, including call recordings.</p>
      <h2 style={h}>Contact</h2>
      <p>For privacy questions or to request account deletion, email <a href="mailto:ashrafflefl2030@gmail.com" style={{ textDecoration: 'underline', overflowWrap: 'anywhere' }}>ashrafflefl2030@gmail.com</a>.</p>
      <h2 style={h}>Terms</h2>
      <p>Use the app kindly and lawfully. Scores are practice feedback, not an official language certification. The service is provided as is, with no guarantee of uninterrupted availability.</p>
      <p style={{ color: '#64748b', fontSize: 13 }}>This is a plain-language notice, not legal advice. A company deploying the app should have its own counsel review it.</p>
    </main>
  );
}
