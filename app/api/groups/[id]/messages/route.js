import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember } from '../../../../lib/db';
import { cleanText, cleanName } from '../../../../lib/safety';
import { checkChatRate } from '../../../../lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { text } = await req.json();
    if (!text || !text.trim()) return Response.json({ error: 'text_required', message: 'Please write a message first.' }, { status: 400 });
    // Members only: posting does NOT auto-join you. Join first.
    const lim = checkChatRate(auth.user.id);
    if (!lim.allowed) return Response.json({ error: 'too_many_attempts', message: 'You are sending messages too fast — please wait a minute.' }, { status: 429 });
    const g0 = auth.db.groups.find((x) => x.id === id);
    if (!g0) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (!isGroupMember(g0, auth.user.id)) return Response.json({ error: 'not_a_member', message: 'Join this group before posting.' }, { status: 403 });
    const msg = await mutateDb(async (db) => {
      const g = db.groups.find((x) => x.id === id);
      if (!g || !isGroupMember(g, auth.user.id)) return null;
      const cleaned = cleanText(text);
      const m = { userId: auth.user.id, name: cleanName(auth.user.name).name, text: cleaned.text, filtered: cleaned.flagged, at: new Date().toISOString() };
      g.messages.push(m);
      return m;
    });
    if (!msg) return Response.json({ error: 'not_a_member', message: 'Join this group before posting.' }, { status: 403 });
    return Response.json({ message: msg, filtered: !!msg?.filtered });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
