import { cookies } from 'next/headers';
import { loadDb, saveDb, publicUser } from '../../../lib/db';
import { hashPassword, newSessionToken, hashToken, sessionCookie, isStorageError, storageErrorResponse, validEmail, getClientIp } from '../../../lib/auth';
import { recordRateLimit } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  try {
    const { email, password } = await req.json();
    if (!validEmail(email) || !password) return Response.json({ error: 'invalid_credentials' }, { status: 400 });
    const db = await loadDb();
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || !user.passHash || hashPassword(password, user.salt) !== user.passHash) {
      // 5 failed logins per 10 minutes per email, stored in the Blob DB
      // so it holds across serverless instances. Keyed on email (not
      // IP): some networks rotate the client IP on every request, which
      // made an IP+email key useless — verified live.
      const allowed = await recordRateLimit(`login:email:${email.trim().toLowerCase()}`, 5, 600000);
      if (!allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many failed sign-in attempts — please wait 10 minutes and try again.' }, { status: 429 });
      return Response.json({ error: 'invalid_credentials', message: 'Email or password is incorrect.' }, { status: 401 });
    }
    const token = newSessionToken();
    db.sessions.push({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() });
    await saveDb(db);
    (await cookies()).set(sessionCookie(token));
    return Response.json({ user: publicUser(user) });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
