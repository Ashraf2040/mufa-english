import { mutateDb, newId, recordRateLimit } from '../../../lib/db';
import { newResetToken, hashResetToken, isStorageError, storageErrorResponse, validEmail, getClientIp } from '../../../lib/auth';
export const dynamic = 'force-dynamic';

// Request a password reset. The token infrastructure is real: a secure
// random token is created, only its SHA-256 hash is stored, it expires
// after 1 hour and is single-use (see /api/auth/reset-password).
// HONEST LIMIT: no email provider is configured for MUFA English, so no
// reset email is actually sent yet. This endpoint never claims one was
// sent and never returns a token — a token emailed to the wrong person
// would be an account takeover. When an email provider (e.g. Resend or
// SendGrid) is connected, this is the place to send the link:
//   https://mufa-english.vercel.app/reset?token=<raw-token>
// Until then, legacy no-password accounts should use "Set a password"
// and signed-in users should use "Change password" in My account.
export async function POST(req) {
  try {
    const { email } = await req.json();
    if (!validEmail(email)) return Response.json({ error: 'invalid_email', message: 'Please enter a valid email address.' }, { status: 400 });
    const em = email.trim().toLowerCase();
    const ip = getClientIp(req);
    const allowedEmail = await recordRateLimit(`forgot-password:${em}`);
    const allowedIp = await recordRateLimit(`forgot-password:ip:${ip}`);
    if (!allowedEmail || !allowedIp) return Response.json({ error: 'too_many_attempts', message: 'Too many attempts — please wait an hour and try again.' }, { status: 429 });

    await mutateDb(async (db) => {
      if (!Array.isArray(db.resetTokens)) db.resetTokens = [];
      const user = db.users.find((u) => u.email === em);
      // Only password accounts get a token. No-password (legacy) accounts
      // use the set-password flow instead, and unknown emails get nothing
      // — the response below is identical either way.
      if (user && user.passHash) {
        const token = newResetToken();
        db.resetTokens.push({
          id: newId('rt'),
          userId: user.id,
          email: em,
          tokenHash: hashResetToken(token),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          usedAt: null,
          createdAt: new Date().toISOString(),
        });
      }
      return { ok: true };
    });
    return Response.json({
      ok: true,
      delivered: false,
      emailConfigured: false,
      message: 'Email sending is not set up for MUFA English yet, so no reset email was sent. If your account was created with Continue with Google and has no password yet, use “Set a first password” below instead. If you can still sign in, use “Change password” in My account (Progress tab).',
    });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
