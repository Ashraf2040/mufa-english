import { cookies } from 'next/headers';
import { loadDb, saveDb } from '../../../lib/db';
import { hashToken, clearSessionCookie, COOKIE_NAME, isStorageError, storageErrorResponse } from '../../../lib/auth';
export const dynamic = 'force-dynamic';
export async function POST() {
  try {
    const token = (await cookies()).get(COOKIE_NAME)?.value;
    if (token) {
      const db = await loadDb();
      db.sessions = db.sessions.filter((s) => s.tokenHash !== hashToken(token));
      await saveDb(db);
    }
    (await cookies()).set(clearSessionCookie());
    return Response.json({ ok: true });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); (await cookies()).set(clearSessionCookie()); return Response.json({ ok: true }); }
}
