import { cookies } from 'next/headers';
import { requireUser, isStorageError, storageErrorResponse, sessionCookie } from '../../../lib/auth';
import { publicUser, mutateDb } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ user: null });
    return Response.json({ user: publicUser(auth.user) });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}

// DELETE: the signed-in user deletes their OWN account. Removes the
// user, their sessions, progress, reset tokens and block entries.
// Groups they created are deleted only when they are the last member;
// otherwise the oldest remaining member becomes the creator and the
// group, its messages and its videos stay intact for everyone else.
export async function DELETE() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const id = auth.user.id;
    const email = auth.user.email;
    await mutateDb(async (db) => {
      db.users = db.users.filter((u) => u.id !== id);
      db.sessions = db.sessions.filter((s) => s.userId !== id);
      delete db.progress[id];
      db.resetTokens = (db.resetTokens || []).filter((t) => t.email !== email);
      const kept = [];
      for (const g of db.groups || []) {
        g.members = (g.members || []).filter((m) => m !== id);
        if (g.creatorId === id) {
          if (g.members.length === 0) continue; // last member: group goes away with its creator
          g.creatorId = g.members[0];
        }
        kept.push(g);
      }
      db.groups = kept;
      if (db.blocks && db.blocks[id]) delete db.blocks[id];
      for (const k of Object.keys(db.blocks || {})) db.blocks[k] = db.blocks[k].filter((b) => b !== id);
    });
    cookies().set(sessionCookie(''));
    return Response.json({ ok: true });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
