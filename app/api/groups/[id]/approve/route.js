import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// Approve (or decline) a pending join request. Only the group creator
// may do this — groups are private by default.
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const userId = String(body?.userId || '');
    const approve = body?.approve !== false;
    const out = await mutateDb(async (db) => {
      const g = db.groups.find((x) => x.id === id);
      if (!g) return null;
      if (g.creatorId !== auth.user.id) return { error: 'not_creator' };
      if (!Array.isArray(g.pending)) g.pending = [];
      const req0 = g.pending.find((p) => p.userId === userId);
      if (!req0) return { error: 'request_not_found' };
      g.pending = g.pending.filter((p) => p.userId !== userId);
      if (approve && !isGroupMember(g, userId)) {
        g.members.push(userId);
        g.messages.push({ userId: 'mia', name: 'Reham', text: `${req0.name} joined the group — say hello!`, at: new Date().toISOString() });
      }
      return { group: { ...g, messages: g.messages.slice(-50) }, approved: approve };
    });
    if (out === null) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (out.error === 'not_creator') return Response.json({ error: 'not_creator', message: 'Only the group creator can approve join requests.' }, { status: 403 });
    if (out.error) return Response.json({ error: out.error }, { status: 404 });
    return Response.json(out);
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
