import { requireAdmin, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// DELETE: remove a user account (for cleaning up test accounts, for
// example). An admin cannot delete themselves (that could strand the
// app with no admin — the owner seed would re-grant the owner, but the
// dashboard blocks it anyway), but CAN delete another admin, so the
// owner can remove a test admin account.
export async function DELETE(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    if (id === auth.user.id) return Response.json({ error: 'cannot_delete_self' }, { status: 400 });
    const target = auth.db.users.find((u) => u.id === id);
    if (!target) return Response.json({ error: 'user_not_found' }, { status: 404 });
    await mutateDb(async (db) => {
      db.users = db.users.filter((u) => u.id !== id);
      db.sessions = db.sessions.filter((s) => s.userId !== id);
      delete db.progress[id];
      for (const g of db.groups || []) {
        g.members = (g.members || []).filter((m) => m !== id);
        if (g.creatorId === id) g.creatorId = auth.user.id;
      }
      if (db.blocks && db.blocks[id]) delete db.blocks[id];
      for (const k of Object.keys(db.blocks || {})) db.blocks[k] = db.blocks[k].filter((b) => b !== id);
    });
    return Response.json({ ok: true });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
