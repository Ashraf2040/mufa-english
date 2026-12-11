import { cookies } from 'next/headers';
import { mutateDb, publicUser, recordRateLimit } from '../../../lib/db';
import { hashPassword, newSalt, newSessionToken, hashToken, sessionCookie, hashResetToken, isStorageError, storageErrorResponse, getClientIp } from '../../../lib/auth';
export const dynamic = 'force-dynamic';

// Consume a password-reset token: single-use, 1-hour expiry, only the
// SHA-256 hash is stored server-side. On success every existing session
// for the user is revoked and a fresh session is issued.
export async function POST(req) {
  try {
    const { token, password, confirmPassword } = await req.json();
    if (!token || typeof token !== 'string') return Response.json({ error: 'invalid_token', message: 'This reset link is not valid. Please request a new one.' }, { status: 400 });
    if (!password || password.length < 6) return Response.json({ error: 'password_too_short', message: 'Password must be at least 6 characters.' }, { status: 400 });
    if (password !== confirmPassword) return Response.json({ error: 'passwords_do_not_match', message: 'The two passwords do not match.' }, { status: 400 });
    const ip = getClientIp(req);
    const allowed = await recordRateLimit(`reset-password:ip:${ip}`);
    if (!allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many attempts — please wait an hour and try again.' }, { status: 429 });

    const newToken = newSessionToken();
    const result = await mutateDb(async (db) => {
      if (!Array.isArray(db.resetTokens)) db.resetTokens = [];
      const rec = db.resetTokens.find((t) => t.tokenHash === hashResetToken(token));
      if (!rec) return { error: 'invalid_token' };
      if (rec.usedAt) return { error: 'invalid_token' };
      if (new Date(rec.expiresAt).getTime() <= Date.now()) return { error: 'token_expired' };
      const user = db.users.find((u) => u.id === rec.userId);
      if (!user) return { error: 'invalid_token' };
      const salt = newSalt();
      user.passHash = hashPassword(password, salt);
      user.salt = salt;
      user.google = false;
      rec.usedAt = new Date().toISOString();
      db.sessions = db.sessions.filter((s) => s.userId !== user.id);
      db.sessions.push({ tokenHash: hashToken(newToken), userId: user.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() });
      return { user: publicUser(user) };
    });
    if (result.error === 'invalid_token') return Response.json({ error: 'invalid_token', message: 'This reset link is not valid or has already been used. Please request a new one.' }, { status: 400 });
    if (result.error === 'token_expired') return Response.json({ error: 'token_expired', message: 'This reset link has expired (links last 1 hour). Please request a new one.' }, { status: 400 });
    (await cookies()).set(sessionCookie(newToken));
    return Response.json({ user: result.user });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
