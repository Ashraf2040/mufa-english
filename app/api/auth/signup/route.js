import { cookies } from 'next/headers';
import { loadDb, saveDb, newId, publicUser, isAdminEmail } from '../../../lib/db';
import { hashPassword, newSalt, newSessionToken, hashToken, sessionCookie, isStorageError, storageErrorResponse, validEmail, getClientIp } from '../../../lib/auth';
import { checkRateLimit } from '../../../lib/ratelimit';
import { cleanName } from '../../../lib/safety';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  try {
    const { name, email, password } = await req.json();
    if (!name || typeof name !== 'string' || !name.trim()) return Response.json({ error: 'name_required' }, { status: 400 });
    const lim = checkRateLimit(`signup:${getClientIp(req)}`, 10, 3600000);
    if (!lim.allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many accounts created from this device — please try again later.' }, { status: 429 });
    if (!validEmail(email)) return Response.json({ error: 'invalid_email' }, { status: 400 });
    if (!password || password.length < 6) return Response.json({ error: 'password_too_short', message: 'Password must be at least 6 characters.' }, { status: 400 });
    const db = await loadDb();
    const em = email.trim().toLowerCase();
    if (db.users.find((u) => u.email === em)) return Response.json({ error: 'email_taken', message: 'This email already has an account — sign in instead.' }, { status: 409 });
    const salt = newSalt();
    const user = { id: newId('u'), name: cleanName(name).name, email: em, passHash: hashPassword(password, salt), salt, google: false, role: isAdminEmail(em) ? 'admin' : 'user', createdAt: new Date().toISOString() };
    db.users.push(user);
    const token = newSessionToken();
    db.sessions.push({ tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() });
    await saveDb(db);
    (await cookies()).set(sessionCookie(token));
    return Response.json({ user: publicUser(user) });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
