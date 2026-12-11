import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// POST: dismiss an announcement for the signed-in user only.
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    await mutateDb(async (db) => {
      const u = db.users.find((x) => x.id === auth.user.id);
      if (!u) return;
      if (!Array.isArray(u.dismissedAnnouncements)) u.dismissedAnnouncements = [];
      if (!u.dismissedAnnouncements.includes(id)) u.dismissedAnnouncements.push(id);
    });
    return Response.json({ ok: true });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
