import { requireAdmin, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { mutateDb } from '../../../lib/db';
import { youtubeId } from '../../../lib/youtube';
import { SOUNDS } from '../../../data/phonics44';
import { allRules } from '../../../data/grammar/index';
export const dynamic = 'force-dynamic';

// Admin video management: replace any Sounds/Grammar video with another
// YouTube video (e.g. the admin's own filming, uploaded to YouTube and
// pasted as a link), remove a video, or restore the original.
// Keys are stable per video: "sound:<sym>" (e.g. "sound:θ") or
// "grammar:<ruleId>" (e.g. "grammar:a1-be") — they survive data edits.
// Overrides live in db.videoOverrides; no override = the built-in video.
//
// POST body: { key, action: 'replace' | 'remove' | 'restore', url? }
//   replace: url is required — a YouTube watch / youtu.be / embed / Shorts /
//            live link; only the video ID is stored.
//   remove:  the video is hidden for everyone until restored.
//   restore: the override is deleted and the original video returns.
// GET: the full overrides map (admin view).
// Writes are admin-only (403 otherwise). Direct file upload is NOT part
// of this: big video uploads are unreliable through serverless requests,
// so the admin uploads their filming to YouTube (unlisted if they like)
// and pastes the link.
const KEY_RE = /^(sound|grammar):(.+)$/;

function keyExists(key) {
  const m = String(key || '').match(KEY_RE);
  if (!m) return false;
  if (m[1] === 'sound') return SOUNDS.some((s) => s.sym === m[2]);
  return allRules().some((r) => r.id === m[2]);
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    return Response.json({ overrides: auth.db.videoOverrides || {} });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const key = String(body.key || '').trim();
    const action = String(body.action || '').trim();
    if (!KEY_RE.test(key)) return Response.json({ error: 'invalid_key', message: 'That video could not be found.' }, { status: 400 });
    if (!keyExists(key)) return Response.json({ error: 'unknown_video', message: 'That video could not be found.' }, { status: 404 });
    if (!['replace', 'remove', 'restore'].includes(action)) return Response.json({ error: 'invalid_action', message: 'Unknown action.' }, { status: 400 });
    let replacement = null;
    if (action === 'replace') {
      replacement = youtubeId(body.url);
      if (!replacement) return Response.json({ error: 'invalid_youtube_link', message: 'Paste a YouTube link (watch, Shorts or youtu.be).' }, { status: 400 });
    }
    const now = new Date().toISOString();
    const overrides = await mutateDb(async (db) => {
      if (!db.videoOverrides || typeof db.videoOverrides !== 'object') db.videoOverrides = {};
      if (action === 'restore') delete db.videoOverrides[key];
      else if (action === 'remove') db.videoOverrides[key] = { removed: true, by: auth.user.name, at: now };
      else db.videoOverrides[key] = { youtubeId: replacement, by: auth.user.name, at: now };
      return db.videoOverrides;
    });
    return Response.json({ overrides });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
