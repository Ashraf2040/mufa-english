import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
// Join a group. Groups are private by default: joining needs the group's
// invite code. Without a code, the request is saved as a pending request
// for the creator to approve — the learner is NOT added as a member.
export async function POST(req, { params }) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const code = String(body?.inviteCode || '').trim().toUpperCase();
    const out = await mutateDb(async (db) => {
      const g = db.groups.find((x) => x.id === params.id);
      if (!g) return null;
      if (isGroupMember(g, auth.user.id)) return { group: { ...g, messages: g.messages.slice(-50) }, already: true };
      if (g.private !== false) {
        if (code && g.inviteCode && code === String(g.inviteCode).toUpperCase()) {
          g.members.push(auth.user.id);
          g.pending = (g.pending || []).filter((p) => p.userId !== auth.user.id);
          g.messages.push({ userId: 'mia', name: 'Reham', text: `${auth.user.name} joined the group — say hello!`, at: new Date().toISOString() });
          return { group: { ...g, messages: g.messages.slice(-50) }, joined: true };
        }
        if (code) return { error: 'invalid_invite_code', message: 'That invite code is not right for this group. Ask a member for the code, or request to join.' };
        if (!Array.isArray(g.pending)) g.pending = [];
        if (!g.pending.some((p) => p.userId === auth.user.id)) {
          g.pending.push({ userId: auth.user.id, name: auth.user.name, at: new Date().toISOString() });
        }
        return { pending: true, message: 'Your request to join was sent to the group creator. You will be able to read the group chat once they approve you.' };
      }
      g.members.push(auth.user.id);
      g.messages.push({ userId: 'mia', name: 'Reham', text: `${auth.user.name} joined the group — say hello!`, at: new Date().toISOString() });
      return { group: { ...g, messages: g.messages.slice(-50) }, joined: true };
    });
    if (out === null) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (out.error) return Response.json({ error: out.error, message: out.message }, { status: 403 });
    return Response.json(out);
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
