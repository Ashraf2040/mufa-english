import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
export const dynamic = 'force-dynamic';
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const num = (v) => (typeof v === 'number' ? v : (v && typeof v.score === 'number' ? v.score : null));

// GET /api/groups/:id/team[?format=csv] — team progress for the group
// MANAGER (creator) only: per member lessons done, average score, XP,
// streak, certificates, last active. Chat content is never included.
export async function GET(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const g = auth.db.groups.find((x) => x.id === id);
    if (!g) return Response.json({ error: 'group_not_found' }, { status: 404 });
    if (g.creatorId !== auth.user.id) return Response.json({ error: 'forbidden', message: 'Only the team manager can see team progress.' }, { status: 403 });
    const rows = g.members.map((uid) => {
      const u = auth.db.users.find((x) => x.id === uid);
      const p = auth.db.progress[uid] || {};
      const scores = Object.values(p.lessons || {}).map(num).filter((x) => x !== null);
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
      const certs = (p.certificates || []).map((c) => c.level);
      const topCert = LEVELS.filter((l) => certs.includes(l)).pop() || '';
      return {
        id: uid, name: u?.name || 'Member', email: u?.email || '', lessonsDone: scores.length, avgScore: avg,
        xp: p.xp || 0, streak: p.streak || 0, certificates: topCert, lastActive: p.lastActive || '',
        isManager: uid === g.creatorId,
      };
    });
    if (new URL(req.url).searchParams.get('format') === 'csv') {
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const head = ['Name', 'Email', 'Lessons completed', 'Average score', 'XP', 'Day streak', 'Highest certificate', 'Last active'];
      const lines = [head.map(esc).join(',')].concat(rows.map((r) => [r.name, r.email, r.lessonsDone, r.avgScore ?? '', r.xp, r.streak, r.certificates, r.lastActive].map(esc).join(',')));
      return new Response('\uFEFF' + lines.join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="team-progress-${g.name.replace(/[^A-Za-z0-9]+/g, '-')}.csv"` } });
    }
    const done = rows.filter((r) => r.lessonsDone > 0).length;
    return Response.json({ group: { id: g.id, name: g.name, level: g.level }, rows, summary: { members: rows.length, active: done, completionRate: rows.length ? Math.round((done / rows.length) * 100) : 0, avgScore: (() => { const a = rows.map((r) => r.avgScore).filter((x) => x !== null); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; })() } });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
