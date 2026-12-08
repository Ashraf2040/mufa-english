process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';

const { newDb, DataType } = await import('pg-mem');
const mem = newDb();
let lockCalls = 0;
mem.public.registerFunction({ name: 'pg_advisory_xact_lock', args: [DataType.text], returns: DataType.void, implementation: () => { lockCalls++; } });
const pgAdapter = mem.adapters.createPg();
const pool = new pgAdapter.Pool();
const neon = await import('/home/sandbox/mufa-english/app/lib/neon-db.js');
neon._setPool(pool);
const db = await import('/home/sandbox/mufa-english/app/lib/db.js');

let failures = 0;
const ok = (cond, name) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) failures++; };

// 1. empty load works
const d0 = await db.loadDb();
ok(d0.users.length === 0 && d0.groups.length === 0, 'initial empty load');

// 2. signup-like mutate
await db.mutateDb(async (d) => {
  d.users.push({ id: 'u_1', name: 'Ashraf', email: 'a@b.com', passHash: 'x', salt: 'y', role: 'user', createdAt: '2026-01-01' });
  d.sessions.push({ tokenHash: 'th_1', userId: 'u_1', expiresAt: '2027-01-01' });
});
const d1 = await db.loadDb();
ok(d1.users.length === 1 && d1.users[0].email === 'a@b.com', 'user persisted');
ok(d1.sessions.length === 1 && d1.sessions[0].tokenHash === 'th_1', 'session persisted');

// 3. progress object keyed by userId
await db.mutateDb(async (d) => {
  const p = db.ensureProgress(d, 'u_1');
  db.awardXp(p, 30, { type: 'lesson', level: 'A1', score: 90 });
});
const d2 = await db.loadDb();
ok(d2.progress.u_1 && d2.progress.u_1.xp === 30, 'progress xp persisted');
ok(d2.progress.u_1.streak === 1, 'streak persisted');

// 4. 25 mutateDb calls increment xp by 1 each -> total 30+25; each write takes the advisory lock
const locksBefore = lockCalls;
for (let i = 0; i < 25; i++) {
  await db.mutateDb(async (d) => {
    const p = db.ensureProgress(d, 'u_1');
    p.xp += 1;
  });
}
const d3 = await db.loadDb();
ok(d3.progress.u_1.xp === 55, `mutations committed (xp=${d3.progress.u_1.xp}, want 55)`);
ok(lockCalls - locksBefore >= 25, `advisory lock taken on every write (${lockCalls - locksBefore} calls for 25 writes)`);
// 4b. failing mutation rolls back: xp must stay 55
let threw = false;
try {
  await db.mutateDb(async (d) => { db.ensureProgress(d, 'u_1').xp = 999; throw new Error('boom'); });
} catch { threw = true; }
const d3b = await db.loadDb();
ok(threw && d3b.progress.u_1.xp === 55, 'failed mutation rolled back');

// 5. delete propagation: remove the session
await db.mutateDb(async (d) => { d.sessions = []; });
const d4 = await db.loadDb();
ok(d4.sessions.length === 0, 'row deletion propagates');

// 6. saveDb full replace
const full = db.emptyDb ? null : null;
const d5 = await db.loadDb();
d5.groups.push({ id: 'g_1', name: 'Class', members: ['u_1'], messages: [], videos: [] });
d5.blocks = { u_1: ['u_2'] };
d5.announcements.push({ id: 'an_1', text: 'hi', target: 'all', fromName: 'Reham', at: '2026-01-01' });
d5.reports.push({ id: 'r_1', reason: 'test', at: '2026-01-01' });
d5.resetTokens.push({ id: 'rt_1', email: 'a@b.com', tokenHash: 'z', expiresAt: '2026-01-02', usedAt: null, createdAt: '2026-01-01' });
await db.saveDb(d5);
const d6 = await db.loadDb();
ok(d6.groups.length === 1 && d6.groups[0].name === 'Class', 'group persisted via saveDb');
ok(d6.blocks.u_1 && d6.blocks.u_1[0] === 'u_2', 'blocks persisted');
ok(d6.announcements.length === 1 && d6.reports.length === 1 && d6.resetTokens.length === 1, 'reports/announcements/tokens persisted');

// 7. recordRateLimit through the router
const allowed1 = await db.recordRateLimit('k1', 2, 60000);
const allowed2 = await db.recordRateLimit('k1', 2, 60000);
const allowed3 = await db.recordRateLimit('k1', 2, 60000);
ok(allowed1 === true && allowed2 === true && allowed3 === false, 'rate limiter persists and blocks');

console.log(failures === 0 ? 'ALL TESTS PASSED' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
