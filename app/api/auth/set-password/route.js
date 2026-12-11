import { cookies } from 'next/headers';
import { mutateDb, publicUser, recordRateLimit } from '../../../lib/db';
import { hashPassword, newSalt, newSessionToken, hashToken, sessionCookie, isStorageError, storageErrorResponse, validEmail, getClientIp } from '../../../lib/auth';
export const dynamic = 'force-dynamic';

// Set a FIRST password — only for legacy accounts that have NO password
// hash (e.g. accounts created through the old Gmail-only sign-in).
// Accounts that already have a password are refused here: this endpoint
// can never be used to take over a password-protected account.
export async function POST(req) {
  try {
    const { email, password, confirmPassword } = await req.json();
    if (!validEmail(email)) return Response.json({ error: 'invalid_email', message: 'Please enter a valid email address.' }, { status: 400 });
    if (!password || password.length < 6) return Response.json({ error: 'password_too_short', message: 'Password must be at least 6 characters.' }, { status: 400 });
    if (password !== confirmPassword) return Response.json({ error: 'passwords_do_not_match', message: 'The two passwords do not match.' }, { status: 400 });
    const em = email.trim().toLowerCase();
    const ip = getClientIp(req);
    const allowedEmail = await recordRateLimit(`set-password:${em}`);
    const allowedIp = await recordRateLimit(`set-password:ip:${ip}`);
    if (!allowedEmail || !allowedIp) return Response.json({ error: 'too_many_attempts', message: 'Too many attempts — please wait an hour and try again.' }, { status: 429 });

    const token = newSessionToken();
    const result = await mutateDb(async (db) => {
      const user = db.users.find((u) => u.email === em);
      if (!user) return { error: 'account_not_found' };
      if (user.passHash) return { error: 'password_already_set' };
      const salt = newSalt();
      user.passHash = hashPassword(password, salt);
      user.salt = salt;
      user.google = false;
      db.sessions.push({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() });
      return { user: publicUser(user) };
    });
    if (result.error === 'account_not_found') return Response.json({ error: 'account_not_found', message: 'No account was found for that email.' }, { status: 404 });
    if (result.error === 'password_already_set') return Response.json({ error: 'password_already_set', message: 'This account already has a password — sign in with it, or use “Forgot password?” if you have forgotten it.' }, { status: 403 });
    (await cookies()).set(sessionCookie(token));
    return Response.json({ user: result.user });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
