import { loadDb } from '../../lib/db';
import { isStorageError, storageErrorResponse } from '../../lib/auth';
export const dynamic = 'force-dynamic';

// GET: the admin video overrides map — public on purpose, because every
// signed-in user needs it to know which video to play (or hide) for a
// sound or grammar rule. It contains only YouTube video IDs and removed
// flags — no admin data, no secrets, no user data.
export async function GET() {
  try {
    const db = await loadDb();
    return Response.json({ overrides: db.videoOverrides || {} });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
