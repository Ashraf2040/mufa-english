import { summarizeModality } from '../../../lib/attempt';
import { requireUser, isStorageError, storageErrorResponse } from '../../../lib/auth';
import { mutateDb, ensureProgress, awardXp, isGroupMember } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { groupId, topic, scores, feedback, modalities } = await req.json();
    if (!topic) return Response.json({ error: 'topic_required' }, { status: 400 });
    // Only numeric scores 0–100 count; a call with no real interaction
    // (no scores at all) is not saved as a scored session.
    const clean = {};
    for (const [k, v] of Object.entries(scores || {})) {
      if (typeof v === 'number' && Number.isFinite(v)) clean[k] = Math.max(0, Math.min(100, Math.round(v)));
    }
    if (!Object.keys(clean).length) return Response.json({ error: 'no_interaction', message: 'No speech or text was recorded in this call, so there is nothing to score yet.' }, { status: 400 });
    const overall = Math.round(Object.values(clean).reduce((a, b) => a + b, 0) / Object.keys(clean).length);
    const saved = await mutateDb(async (db) => {
      const p = ensureProgress(db, auth.user.id);
      const session = { id: `live_${Date.now()}`, topic, groupId: groupId || null, scores: clean, overall, feedback: feedback || '', at: new Date().toISOString() };
      p.liveSessions.unshift(session);
      awardXp(p, Math.round(overall / 10), { type: 'call', modality: summarizeModality(Array.isArray(modalities) ? modalities.slice(0, 2) : []), level: null, skill: 'Call practice', score: overall, detail: { topic } });
      // Post to the group feed ONLY if the caller is actually a member
      // of that group. The client must only claim it when posted=true.
      let posted = false;
      if (groupId) {
        const g = db.groups.find((x) => x.id === groupId);
        if (g && isGroupMember(g, auth.user.id)) {
          g.messages.push({ userId: 'mia', name: 'Reham', text: `Live Call finished — topic: "${topic}". ${auth.user.name} scored ${overall}/100. Great speaking, everyone!`, at: new Date().toISOString() });
          posted = true;
        }
      }
      return { session, posted };
    });
    return Response.json(saved);
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
