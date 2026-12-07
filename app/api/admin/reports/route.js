import { requireAdmin, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { mutateDb } from '../../../lib/db';
export const dynamic = 'force-dynamic';
// GET: all group safety reports (admin view). POST { id, status }:
// mark a report 'resolved' or reopen it ('open'). Reports contain only
// the reported message snippet and the reporter's reason — admins do
// NOT get access to full private group chats here.
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const list = [...(auth.db.reports || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
    return Response.json({ reports: list });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const status = body.status === 'resolved' ? 'resolved' : 'open';
    const updated = await mutateDb(async (db) => {
      const r = (db.reports || []).find((x) => x.id === body.id);
      if (!r) return null;
      r.status = status;
      return r;
    });
    if (!updated) return Response.json({ error: 'report_not_found' }, { status: 404 });
    return Response.json({ report: updated });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
