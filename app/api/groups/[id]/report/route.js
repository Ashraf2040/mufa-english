import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember, newId } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// POST: report a message or a member. Saved for the group creator/admin.
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const body = await req.json();
    const { targetUserId, targetName, messageId, messageText, reason } = body || {};
    const g = auth.db.groups.find((x) => x.id === id);
    if (!g) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (!isGroupMember(g, auth.user.id)) return Response.json({ error: 'not_a_member' }, { status: 403 });
    const report = await mutateDb(async (db) => {
      const r = { id: newId('rep'), groupId: id, reporterId: auth.user.id, reporterName: auth.user.name, targetUserId: targetUserId || null, targetName: targetName || '', messageId: messageId || null, messageText: String(messageText || '').slice(0, 300), reason: String(reason || 'Reported').slice(0, 200), at: new Date().toISOString(), status: 'open' };
      db.reports.push(r);
      return r;
    });
    return Response.json({ report });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
