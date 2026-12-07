import { requireAdmin, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { mutateDb, newId } from '../../../lib/db';
export const dynamic = 'force-dynamic';
// GET: every announcement (admin view). POST: send one — to all users
// ({ target: 'all' }) or to selected users ({ target: 'selected',
// userIds: [...] }). Announcements appear on the user's Home as a
// banner they can dismiss; they are never forced and never contain
// private data.
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const list = [...(auth.db.announcements || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
    return Response.json({ announcements: list });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const text = String(body.text || '').trim().slice(0, 500);
    if (!text) return Response.json({ error: 'text_required', message: 'Write the announcement first.' }, { status: 400 });
    const now = new Date().toISOString();
    const created = await mutateDb(async (db) => {
      if (!Array.isArray(db.announcements)) db.announcements = [];
      const out = [];
      if (body.target === 'selected' && Array.isArray(body.userIds) && body.userIds.length) {
        for (const uid of body.userIds) {
          if (!db.users.some((u) => u.id === uid)) continue;
          const a = { id: newId('ann'), text, target: uid, fromName: auth.user.name, at: now };
          db.announcements.push(a);
          out.push(a);
        }
      } else {
        const a = { id: newId('ann'), text, target: 'all', fromName: auth.user.name, at: now };
        db.announcements.push(a);
        out.push(a);
      }
      return out;
    });
    return Response.json({ announcements: created });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
