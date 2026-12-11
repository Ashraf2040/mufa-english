import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { mutateDb, isGroupMember } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
export async function POST(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { url, title } = await req.json();
    if (!url || !/youtube\.com|youtu\.be/.test(url)) return Response.json({ error: 'youtube_only', message: 'Please paste a YouTube link.' }, { status: 400 });
    const g0 = auth.db.groups.find((x) => x.id === id);
    if (!g0) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (!isGroupMember(g0, auth.user.id)) return Response.json({ error: 'not_a_member', message: 'Join this group before sharing a video.' }, { status: 403 });
    const video = await mutateDb(async (db) => {
      const g = db.groups.find((x) => x.id === id);
      if (!g || !isGroupMember(g, auth.user.id)) return null;
      const v = { url: url.trim(), title: (title || 'Shared video').trim().slice(0, 120), at: new Date().toISOString(), by: auth.user.name };
      g.videos.push(v);
      g.messages.push({ userId: auth.user.id, name: auth.user.name, text: `Shared a video: ${v.title} — what did you think of it?`, at: new Date().toISOString() });
      return v;
    });
    if (!video) return Response.json({ error: 'not_a_member', message: 'Join this group before sharing a video.' }, { status: 403 });
    return Response.json({ video });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
