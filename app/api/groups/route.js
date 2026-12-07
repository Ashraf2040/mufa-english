import { requireUser, isStorageError, storageErrorResponse } from '../../lib/auth';
import { mutateDb, newId, ensureProgress, isGroupMember, groupSummary } from '../../lib/db';
import { firstName } from '../../lib/personalize';
export const dynamic = 'force-dynamic';
// GET returns ONLY groups the signed-in learner has joined —
// chat, names and scores of other groups are never sent to non-members.
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const blocked = (auth.db.blocks && auth.db.blocks[auth.user.id]) || [];
    const groups = auth.db.groups
      .filter((g) => isGroupMember(g, auth.user.id))
      .map((g) => ({ ...g, messages: g.messages.filter((m) => !blocked.includes(m.userId)).slice(-50) }));
    const myReports = (auth.db.reports || []).filter((r) => groups.some((g) => g.id === r.groupId && g.creatorId === auth.user.id));
    return Response.json({ groups, blocked, reports: myReports });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { name, level } = await req.json();
    if (!name || !name.trim()) return Response.json({ error: 'name_required', message: 'Please enter a group name.' }, { status: 400 });
    const group = await mutateDb(async (db) => {
      // Groups are PRIVATE by default (many learners are children):
      // nobody can join without the invite code or the creator's approval.
      const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
      const g = { id: newId('g'), name: name.trim().slice(0, 80), level: level || 'B1', creatorId: auth.user.id, members: [auth.user.id], private: true, inviteCode, pending: [], messages: [{ userId: 'mia', name: 'Reham', text: `Welcome to ${name.trim()}! ${firstName(auth.user)}, introduce yourself and practise together.`, at: new Date().toISOString() }], videos: [] };
      db.groups.push(g);
      return g;
    });
    return Response.json({ group });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
