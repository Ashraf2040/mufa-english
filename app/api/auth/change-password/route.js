import { cookies } from 'next/headers';
import { mutateDb, recordRateLimit } from '../../../lib/db';
import { requireUser, hashPassword, newSalt, hashToken, COOKIE_NAME, isStorageError, storageErrorResponse, getClientIp } from '../../../lib/auth';
export const dynamic = 'force-dynamic';

// Change password while signed in. The current password is required, so
// a stolen session cookie alone is not enough to lock the owner out —
// other sessions are revoked, the current session is kept.
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized', message: 'Please sign in again.' }, { status: 401 });
    const { currentPassword, newPassword, confirmPassword } = await req.json();
    if (!newPassword || newPassword.length < 6) return Response.json({ error: 'password_too_short', message: 'Password must be at least 6 characters.' }, { status: 400 });
    if (newPassword !== confirmPassword) return Response.json({ error: 'passwords_do_not_match', message: 'The two new passwords do not match.' }, { status: 400 });
    const ip = getClientIp(req);
    const allowed = await recordRateLimit(`change-password:${auth.user.id}`);
    const allowedIp = await recordRateLimit(`change-password:ip:${ip}`);
    if (!allowed || !allowedIp) return Response.json({ error: 'too_many_attempts', message: 'Too many attempts — please wait an hour and try again.' }, { status: 429 });

    const currentTokenHash = hashToken((await cookies()).get(COOKIE_NAME)?.value || '');
    const result = await mutateDb(async (db) => {
      const user = db.users.find((u) => u.id === auth.user.id);
      if (!user) return { error: 'unauthorized' };
      if (!user.passHash) return { error: 'no_password_set' };
      if (hashPassword(currentPassword || '', user.salt) !== user.passHash) return { error: 'current_password_incorrect' };
      const salt = newSalt();
      user.passHash = hashPassword(newPassword, salt);
      user.salt = salt;
      user.google = false;
      // Revoke every other session for this user; keep this one.
      db.sessions = db.sessions.filter((s) => s.userId !== user.id || s.tokenHash === currentTokenHash);
      return { ok: true };
    });
    if (result.error === 'no_password_set') return Response.json({ error: 'no_password_set', message: 'This account has no password yet — use “Set a first password” on the sign-in screen instead.' }, { status: 400 });
    if (result.error === 'current_password_incorrect') return Response.json({ error: 'current_password_incorrect', message: 'Your current password is incorrect.' }, { status: 401 });
    if (result.error === 'unauthorized') return Response.json({ error: 'unauthorized', message: 'Please sign in again.' }, { status: 401 });
    return Response.json({ ok: true });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
