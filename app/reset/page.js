'use client';
import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { MiaAvatar } from '../components/Avatar';

const HUMAN = {
  password_too_short: 'Password must be at least 6 characters.',
  passwords_do_not_match: 'The two passwords do not match.',
  invalid_token: 'This reset link is not valid or has already been used. Please request a new one.',
  token_expired: 'This reset link has expired (links last 1 hour). Please request a new one.',
  too_many_attempts: 'Too many attempts — please wait an hour and try again.',
  server_error: 'Something went wrong — please try again.',
};
function human(msg) { return HUMAN[msg] || msg || 'Something went wrong — please try again.'; }

function ResetForm() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || 'Request failed');
      setDone(true);
    } catch (e2) { setErr(human(e2.message)); } finally { setBusy(false); }
  }
  return (
    <div className="app">
      <div className="topbar"><h1>MUFA <span>English</span></h1><div className="sub">Learn English with Reham — A1 to C1</div></div>
      <div className="main">
        <div className="card center">
          <MiaAvatar size={90} />
          <h2 style={{ marginTop: 8 }}>Reset your password</h2>
          <p className="muted">Choose a new password for your MUFA English account. Reset links last 1 hour and can only be used once.</p>
        </div>
        <div className="card">
          {!token && <div className="error">This reset link is missing its token. Please request a new password reset from the sign-in screen.</div>}
          {done ? (
            <div className="success">Your password has been reset and you are now signed in. <a href="/">Open MUFA English →</a></div>
          ) : token ? (
            <form onSubmit={submit}>
              <label>New password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required />
              <label>Confirm new password</label>
              <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Type it again" required />
              {err && <div className="error">{err}</div>}
              <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : 'Reset my password'}</button>
            </form>
          ) : null}
          <p className="small center" style={{ marginTop: 12 }}><a href="/">← Back to sign in</a></p>
        </div>
      </div>
    </div>
  );
}

export default function ResetPage() {
  return (
    <Suspense fallback={<div className="app"><div className="main center" style={{ paddingTop: 80 }}><p className="muted">Loading…</p></div></div>}>
      <ResetForm />
    </Suspense>
  );
}
