import { requireAdmin, isStorageError, storageErrorResponse } from '../../../lib/auth';
export const dynamic = 'force-dynamic';
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

// GET: all registered users for the admin dashboard.
// NEVER returns passwords, password hashes or salts — those are not
// even in this response shape. Admins also cannot read private group
// chats; this route only returns account + progress summaries.
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (!auth) return Response.json({ error: 'forbidden', message: 'Admin only.' }, { status: 403 });
    const { db } = auth;
    const users = db.users.map((u) => {
      const p = db.progress[u.id] || {};
      const lessons = p.lessons || {};
      let level = '—';
      let best = 0;
      for (const lv of LEVELS) {
        const n = Object.keys(lessons).filter((k) => k.startsWith(lv + ':')).length;
        if (n > best) { best = n; level = lv; }
      }
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || 'user',
        createdAt: u.createdAt || null,
        level,
        xp: p.xp || 0,
        streak: p.streak || 0,
        lastActive: p.lastActive || null,
        lessonsDone: Object.keys(lessons).length,
        certificates: (p.certificates || []).length,
      };
    });
    return Response.json({ users, total: users.length, admins: users.filter((u) => u.role === 'admin').length });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
