// Auth helpers: PBKDF2 password hashing, session tokens.
// Passwords are NEVER stored in plaintext. Sessions are random 32-byte
// hex tokens; only their SHA-256 hash is stored in the DB.
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { loadDb, StorageNotConfigured } from './db';

export const COOKIE_NAME = 'mufa_session';
const SESSION_DAYS = 30;

export function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

export function newSalt() {
  return crypto.randomBytes(16).toString('hex');
}

export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function newResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getClientIp(req) {
  try {
    const fwd = req.headers.get('x-forwarded-for');
    if (fwd) return fwd.split(',')[0].trim();
    const real = req.headers.get('x-real-ip');
    if (real) return real.trim();
  } catch (e) {}
  return 'unknown';
}

export function sessionCookie(token) {
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    expires,
  };
}

export function clearSessionCookie() {
  return { name: COOKIE_NAME, value: '', httpOnly: true, sameSite: 'lax', path: '/', expires: new Date(0) };
}

// Returns { user, db } or null when there is no valid session.
// Throws StorageNotConfigured when Blob storage is not set up.
export async function requireUser() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const db = await loadDb();
  const hash = hashToken(token);
  const session = db.sessions.find(
    (s) => s.tokenHash === hash && new Date(s.expiresAt).getTime() > Date.now(),
  );
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return { user, db, session };
}

export function isStorageError(e) {
  return e instanceof StorageNotConfigured || (e && e.code === 'storage_not_configured');
}

// Returns { user, db } or null when the caller is not a signed-in admin.
export async function requireAdmin() {
  const auth = await requireUser();
  if (!auth || auth.user.role !== 'admin') return null;
  return auth;
}

export function storageErrorResponse() {
  return Response.json(
    { error: 'storage_not_configured', message: 'Blob storage is not configured. Set BLOB_STORE_ID in the Vercel project settings.' },
    { status: 503 },
  );
}

export function validEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
