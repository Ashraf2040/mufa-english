import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// POST { targetUserId, block: true/false } — block/unblock a member.
// Blocked users are hidden for the blocker only.
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const body = await req.json();
    const { targetUserId, block } = body || {};
    if (!targetUserId || targetUserId === auth.user.id) return Response.json({ error: 'invalid_target' }, { status: 400 });
    const g = auth.db.groups.find((x) => x.id === id);
    if (!g) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (!isGroupMember(g, auth.user.id)) return Response.json({ error: 'not_a_member' }, { status: 403 });
    const blocked = await mutateDb(async (db) => {
      if (!db.blocks) db.blocks = {};
      const list = db.blocks[auth.user.id] || [];
      if (block === false) db.blocks[auth.user.id] = list.filter((id) => id !== targetUserId);
      else if (!list.includes(targetUserId)) list.push(targetUserId);
      db.blocks[auth.user.id] = db.blocks[auth.user.id] || list;
      return db.blocks[auth.user.id];
    });
    return Response.json({ blocked });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
