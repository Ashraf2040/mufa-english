// MUFA English database layer — router.
// Storage engine is chosen by environment, with ZERO code changes in
// the API routes:
//   - DATABASE_URL / POSTGRES_URL present  → Neon Postgres (app/lib/neon-db.js)
//   - otherwise, BLOB_STORE_ID / BLOB_READ_WRITE_TOKEN → Vercel Blob JSON doc (app/lib/blob-db.js)
// The exported surface (loadDb / saveDb / mutateDb / recordRateLimit and
// every helper below) is identical for both engines. When Postgres is
// first configured, the existing Blob document is imported
// automatically (one transaction, all-or-nothing, re-runnable).
import { StorageNotConfigured, blobConfigured, blobLoadDb, blobSaveDb, blobMutateDb, _bindShape as _bindBlobShape } from './blob-db.js';
import { neonConfigured, neonLoadDb, neonSaveDb, neonMutateDb, _bindShape as _bindNeonShape } from './neon-db.js';

export { StorageNotConfigured };

export function storageConfigured() {
  return neonConfigured() || blobConfigured();
}

// Rate limiting for the password flows, persisted so it survives across
// serverless invocations. Max 5 attempts per key per hour.
// Returns true when the attempt is allowed (and records it), false when
// the caller is over the limit.
export async function recordRateLimit(key, max = 5, windowMs = 3600000) {
  return mutateDb(async (db) => {
    if (!Array.isArray(db.resetAttempts)) db.resetAttempts = [];
    const now = Date.now();
    db.resetAttempts = db.resetAttempts.filter((a) => now - a.at < windowMs);
    const count = db.resetAttempts.filter((a) => a.key === key).length;
    if (count >= max) return false;
    db.resetAttempts.push({ key, at: now });
    return true;
  });
}

function afterLoad(db) {
  normaliseRoles(db);
  seedAdminRoles(db);
}

_bindBlobShape(emptyDb, afterLoad);
_bindNeonShape(emptyDb, afterLoad);

const useNeon = () => neonConfigured();

export async function loadDb() {
  if (!storageConfigured()) throw new StorageNotConfigured();
  return useNeon() ? neonLoadDb() : blobLoadDb();
}

export async function saveDb(db) {
  if (!storageConfigured()) throw new StorageNotConfigured();
  return useNeon() ? neonSaveDb(db) : blobSaveDb(db);
}

// Run a read-modify-write so concurrent requests cannot overwrite each
// other's changes (a real transaction + advisory lock on Postgres, a
// serialized promise chain on Blob).
export async function mutateDb(fn) {
  if (!storageConfigured()) throw new StorageNotConfigured();
  return useNeon() ? neonMutateDb(fn) : blobMutateDb(fn);
}

export function emptyDb() {
  return {
    users: [],
    sessions: [],
    progress: {},
    groups: [],
    // Password-reset tokens: { id, userId, email, tokenHash, expiresAt, usedAt, createdAt }
    // Only the SHA-256 hash of a token is stored — never the raw token.
    resetTokens: [],
    // Rate-limit attempts: { key, at } — pruned to the last hour.
    resetAttempts: [],
    // Safety reports: { id, groupId, reporterId, reporterName, targetUserId, targetName, messageId, messageText, reason, at, status }
    reports: [],
    // Admin announcements: { id, text, target: 'all' | userId, fromName, at }
    // 'all' goes to every user; a userId targets one user. Users dismiss
    // them (see user.dismissedAnnouncements) — they are never forced.
    announcements: [],
    // Blocks: { blockerUserId: [blockedUserId, ...] } — blocked users are
    // hidden for the blocker only.
    blocks: {},
    // Admin video overrides: { "<videoKey>": { removed: true } | { youtubeId, by, at } }
    // videoKey is "sound:<sym>" for a Sounds video or "grammar:<ruleId>" for a
    // Grammar rule video. No override = the built-in YouTube video plays.
    // A "removed" override hides that video for everyone; a youtubeId override
    // plays the admin's replacement video instead (e.g. the admin's own filming,
    // uploaded to YouTube and pasted as a link).
    videoOverrides: {},
  };
}

// Rate limiting lives at the top of this file (recordRateLimit).

export function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, google: !!u.google, role: u.role || 'user', createdAt: u.createdAt };
}

// ---- Admin roles -------------------------------------------------------
// The app owner is Ashraf Ahmed. His two known accounts are bootstrapped
// as admins by the seed below; more admins can be added with the
// MUFA_ADMIN_EMAILS env var (comma-separated emails) in Vercel.
// No other admin credentials exist, and this never sets or changes any
// password — it only sets the `role` field on accounts that already exist.
export const OWNER_ADMIN_EMAILS = ['ashrafflefl2030@gmail.com', 'm_a199025@yahoo.com'];

export function adminEmails() {
  const fromEnv = String(process.env.MUFA_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...OWNER_ADMIN_EMAILS, ...fromEnv])];
}

export function isAdminEmail(email) {
  return adminEmails().includes(String(email || '').trim().toLowerCase());
}

// Grants `admin` to the owner's / env-listed accounts, but ONLY when no
// admin exists yet — so an admin can never be created or removed by this
// seed after the first one is in place. Returns true when it changed
// anything. Pure (mutates the passed db object); callers persist it
// through their normal save. Safe to run on every load: it is idempotent
// and re-applies until a save persists it.
export function seedAdminRoles(db) {
  if (!db || !Array.isArray(db.users)) return false;
  if (db.users.some((u) => u.role === 'admin')) return false;
  const emails = adminEmails();
  let changed = false;
  for (const u of db.users) {
    if (emails.includes(String(u.email || '').toLowerCase())) {
      u.role = 'admin';
      changed = true;
    }
  }
  return changed;
}

// Normalise roles in memory: every account is 'user' unless seeded admin.
export function normaliseRoles(db) {
  if (!db || !Array.isArray(db.users)) return;
  for (const u of db.users) if (!u.role) u.role = 'user';
}

export function ensureProgress(db, userId) {
  if (!db.progress[userId]) {
    db.progress[userId] = {
      xp: 0,
      streak: 0,
      lastActive: null,
      lessons: {},
      pronStages: {},
      certificates: [],
      history: [],
      interviews: [],
      liveSessions: [],
    };
  }
  return db.progress[userId];
}

// Every level has 43 lessons (12 original + 31 imported in Dec 2026).
// A certificate means real completion: at least 70% of the level's
// lessons (30 of 43) finished with a real score of 70% or more, AND an
// average lesson score of 70%+.
export const LESSONS_PER_LEVEL = 43;
export const CERT_MIN_QUALIFYING_LESSONS = 30;
export const CERT_MIN_AVG = 70;

// Real per-level stats: lessons completed / total, qualifying lessons
// (score >= 70), and the average of real scores — never an average of
// a handful of lessons presented as "100% complete".
export function levelStats(p, level) {
  const entries = Object.entries(p.lessons || {}).filter(([k]) => k.startsWith(level + ':'));
  const scores = entries.map(([, v]) => v);
  const done = entries.length;
  const qualifying = scores.filter((s) => s >= 70).length;
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const pct = Math.round((done / LESSONS_PER_LEVEL) * 100);
  return { done, total: LESSONS_PER_LEVEL, qualifying, avg, pct };
}

// Award XP and maintain the daily streak. Returns the updated progress.
// XP is explicit points earned for real work (e.g. 10 per correct quiz
// answer) — it is NEVER the raw 0–100 score, so a fake score cannot
// inflate XP, streaks or certificates.
export function awardXp(p, xp, entry) {
  const today = new Date().toISOString().slice(0, 10);
  // XP growth cap: at most 1000 XP per day, however many requests arrive.
  // A forged or repeated client can never inflate XP faster than this.
  if (!p.xpDay || p.xpDay.date !== today) p.xpDay = { date: today, total: 0 };
  const remaining = Math.max(0, 1000 - p.xpDay.total);
  xp = Math.min(Math.max(0, Math.round(xp || 0)), remaining);
  p.xpDay.total += xp;
  if (p.lastActive !== today) {
    if (p.lastActive) {
      const prev = new Date(p.lastActive);
      const diffDays = Math.round((new Date(today) - prev) / 86400000);
      p.streak = diffDays === 1 ? p.streak + 1 : 1;
    } else {
      p.streak = 1;
    }
    p.lastActive = today;
  }
  p.xp += Math.max(0, Math.round(xp || 0));
  if (entry) {
    p.history.unshift({ ...entry, at: new Date().toISOString() });
    p.history = p.history.slice(0, 200);
  }
  return p;
}

// Certificate rule (see above). Returns the new certificate or null.
export function maybeUnlockCertificate(p, level) {
  const s = levelStats(p, level);
  if (s.qualifying < CERT_MIN_QUALIFYING_LESSONS || s.avg < CERT_MIN_AVG) return null;
  if (p.certificates.find((c) => c.level === level)) return null;
  const cert = {
    level,
    avg: s.avg,
    lessonsCompleted: s.done,
    qualifyingLessons: s.qualifying,
    at: new Date().toISOString(),
  };
  p.certificates.push(cert);
  return cert;
}

// Group membership: only members may list, read or write a group.
export function isGroupMember(g, userId) {
  return !!g && Array.isArray(g.members) && g.members.includes(userId);
}

export function publicGroup(g) {
  if (!g) return null;
  return { id: g.id, name: g.name, level: g.level, creatorId: g.creatorId, members: g.members, messages: g.messages, videos: g.videos };
}

export function groupSummary(g) {
  // Safe to show to non-members: no chat, no names, no scores.
  if (!g) return null;
  return { id: g.id, name: g.name, level: g.level, memberCount: (g.members || []).length };
}
