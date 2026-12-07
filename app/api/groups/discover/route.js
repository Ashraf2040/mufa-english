import { requireUser, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { isGroupMember } from '../../../lib/db';
export const dynamic = 'force-dynamic';
// Discoverable groups: NAME ONLY — no level, no member count, no chat,
// no member names, no scores, until the learner joins. Groups are
// private by default (many learners are children).
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const groups = auth.db.groups
      .filter((g) => !isGroupMember(g, auth.user.id))
      .map((g) => ({ id: g.id, name: g.name }));
    return Response.json({ groups });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
