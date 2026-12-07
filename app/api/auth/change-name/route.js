// POST /api/auth/change-name — change the signed-in account's display name.
// The new name takes effect everywhere immediately: the client updates its
// user state from the returned account, and firstName() is derived from
// user.name at render time (never cached), so greetings, Reham's messages
// and the "You" speaker label all switch at once.
import { requireUser, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { mutateDb } from '../../../lib/db';
import { cleanText } from '../../../lib/safety';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { name } = await req.json();
    const raw = String(name || '').trim();
    if (raw.length < 2 || raw.length > 40) return Response.json({ error: 'invalid_name', message: 'Please enter a name of 2–40 characters.' }, { status: 400 });
    if (!/^[A-Za-zÀ-ÿ'’\- ]+$/.test(raw)) return Response.json({ error: 'invalid_name', message: 'Please use letters, spaces, apostrophes or hyphens only.' }, { status: 400 });
    // Safety: never let a display name smuggle a link, email or phone number
    // (kids safety — names are shown to other learners in groups and calls).
    const { flagged } = cleanText(raw);
    if (flagged) return Response.json({ error: 'invalid_name', message: 'That name contains something that cannot be shown here — please choose another.' }, { status: 400 });
    const user = await mutateDb(async (db) => {
      const acc = db.accounts.find((a) => a.id === auth.user.id);
      if (!acc) return null;
      acc.name = raw;
      return { id: acc.id, email: acc.email, name: acc.name };
    });
    if (!user) return Response.json({ error: 'not_found' }, { status: 404 });
    return Response.json({ ok: true, user });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
