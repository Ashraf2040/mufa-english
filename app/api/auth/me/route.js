import { requireUser, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { publicUser } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ user: null });
    return Response.json({ user: publicUser(auth.user) });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
