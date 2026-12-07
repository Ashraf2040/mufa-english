import { requireUser, isStorageError, storageErrorResponse } from '../../lib/auth';
export const dynamic = 'force-dynamic';
// GET: announcements for the signed-in user — those sent to everyone
// plus those targeted at them, excluding ones they dismissed.
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const dismissed = auth.user.dismissedAnnouncements || [];
    const list = (auth.db.announcements || [])
      .filter((a) => (a.target === 'all' || a.target === auth.user.id) && !dismissed.includes(a.id))
      .sort((a, b) => new Date(b.at) - new Date(a.at));
    return Response.json({ announcements: list });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
