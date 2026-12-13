// Postgres (Neon) storage engine for MUFA English — replaces the
// single-JSON-file Blob database when a connection string is present.
// Zero cost on Neon's free tier; works with the pooled DATABASE_URL the
// Vercel–Neon integration injects (plain node-postgres over TLS).
//
// Concurrency: every write runs in ONE real transaction, and all writers
// take a Postgres transaction-scoped advisory lock, so two serverless
// instances can never clobber each other's save (the old single-file
// race). pg_advisory_xact_lock is transaction-scoped, which is exactly
// what PgBouncer/Neon pooling supports.
//
// The public surface (loadDb/saveDb/mutateDb semantics and the assembled
// document shape) is IDENTICAL to the Blob engine, so no API route
// changes. Collections are stored one row per entity with a JSONB
// payload, keyed properly — no more whole-document rewrites.
import { Pool } from 'pg';
import { blobConfigured, loadBlobDocRaw, StorageNotConfigured } from './blob-db.js';

const NEON_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || '';
const ADVISORY_KEY = 728001;
const CACHE_TTL_MS = 5000;

export function neonConfigured() {
  return Boolean(NEON_URL);
}

let pool = null;
// Test hook: inject a pg-compatible pool (pg-mem) instead of a real one.
export function _setPool(p) { pool = p; schemaReady = false; }
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: NEON_URL,
      ssl: { rejectUnauthorized: false },
      max: 2,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
    });
  }
  return pool;
}

// Live rooms use separate rows, never the main document snapshot.
export function getMeetingPool() { return getPool(); }

// The document shape lives in db.js (emptyDb); injected to avoid a
// circular import, same pattern as blob-db.
let _emptyDb = null;
let _afterLoad = null;
export function _bindShape(emptyDbFn, afterLoadFn) {
  _emptyDb = emptyDbFn;
  _afterLoad = afterLoadFn;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS mufa_users (id text PRIMARY KEY, email text, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_sessions (token_hash text PRIMARY KEY, user_id text, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_progress (user_id text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_groups (id text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_reset_tokens (id text PRIMARY KEY, email text, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_attempts (key text NOT NULL, at bigint NOT NULL, PRIMARY KEY (key, at))`,
  `CREATE TABLE IF NOT EXISTS mufa_reports (id text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_announcements (id text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_blocks (user_id text PRIMARY KEY, data jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS mufa_meta (k text PRIMARY KEY, v jsonb NOT NULL)`,
];

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  const p = getPool();
  for (const stmt of SCHEMA) await p.query(stmt);
  schemaReady = true;
}

let cache = null;
let cacheAt = 0;

// Assemble the legacy document shape from the tables.
async function loadAll(q) {
  const db = _emptyDb();
  const [users, sessions, progress, groups, tokens, attempts, reports, announcements, blocks, meta] = await Promise.all([
    q.query('SELECT data FROM mufa_users'),
    q.query('SELECT data FROM mufa_sessions'),
    q.query('SELECT user_id, data FROM mufa_progress'),
    q.query('SELECT data FROM mufa_groups'),
    q.query('SELECT data FROM mufa_reset_tokens'),
    q.query('SELECT key, at FROM mufa_attempts'),
    q.query('SELECT data FROM mufa_reports'),
    q.query('SELECT data FROM mufa_announcements'),
    q.query('SELECT user_id, data FROM mufa_blocks'),
    q.query("SELECT v FROM mufa_meta WHERE k = 'videoOverrides'"),
  ]);
  db.users = users.rows.map((r) => r.data);
  db.sessions = sessions.rows.map((r) => r.data);
  for (const r of progress.rows) db.progress[r.user_id] = r.data;
  db.groups = groups.rows.map((r) => r.data);
  db.resetTokens = tokens.rows.map((r) => r.data);
  db.resetAttempts = attempts.rows.map((r) => ({ key: r.key, at: Number(r.at) }));
  db.reports = reports.rows.map((r) => r.data);
  db.announcements = announcements.rows.map((r) => r.data);
  for (const r of blocks.rows) db.blocks[r.user_id] = r.data;
  // Admin video overrides live in mufa_meta (a small top-level map, like in
  // the Blob document) so they survive exactly the same on both engines.
  db.videoOverrides = (meta.rows[0] && meta.rows[0].v) || {};
  if (_afterLoad) _afterLoad(db);
  return db;
}

// Sync one keyed collection inside a transaction: upsert everything in
// the document, delete rows that are no longer present. Portable SQL
// (works on real Postgres and pg-mem).
async function syncJsonRows(tx, table, keyCol, rows, keyOf, extraCols) {
  const ids = rows.map(keyOf);
  if (ids.length === 0) {
    await tx.query(`DELETE FROM ${table}`);
  } else {
    await tx.query(`DELETE FROM ${table} WHERE NOT (${keyCol} = ANY($1::text[]))`, [ids]);
  }
  for (const row of rows) {
    const cols = extraCols ? extraCols(row) : colsOf([]);
    await tx.query(
      `INSERT INTO ${table} (${keyCol}${cols.sql ? `, ${cols.sql}` : ''}, data) VALUES ($1${cols.ph}, $${cols.n}) ON CONFLICT (${keyCol}) DO UPDATE SET data = EXCLUDED.data${cols.set ? `, ${cols.set}` : ''}`,
      [keyOf(row), ...(cols.vals || []), JSON.stringify(row)],
    );
  }
}

// Small query-builder helper so syncJsonRows stays readable per table.
function colsOf(defs) {
  // defs: [[colName, value], ...] starting at parameter index 2
  if (!defs.length) return { sql: '', ph: '', vals: [], set: '', n: 2 };
  return {
    sql: defs.map(([c]) => c).join(', '),
    ph: defs.map((_, i) => `, $${i + 2}`).join(''),
    vals: defs.map(([, v]) => v),
    set: defs.map(([c]) => `${c} = EXCLUDED.${c}`).join(', '),
    n: defs.length + 2,
  };
}

async function persistAll(tx, db) {
  await syncJsonRows(tx, 'mufa_users', 'id', db.users || [], (u) => u.id, (u) => colsOf([['email', u.email || null]]));
  await syncJsonRows(tx, 'mufa_sessions', 'token_hash', db.sessions || [], (s) => s.tokenHash, (s) => colsOf([['user_id', s.userId || null]]));
  // progress is an object keyed by userId
  const progRows = Object.entries(db.progress || {}).map(([userId, data]) => ({ userId, data }));
  {
    const ids = progRows.map((r) => r.userId);
    if (ids.length === 0) await tx.query('DELETE FROM mufa_progress');
    else await tx.query('DELETE FROM mufa_progress WHERE NOT (user_id = ANY($1::text[]))', [ids]);
    for (const r of progRows) {
      await tx.query(
        'INSERT INTO mufa_progress (user_id, data) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data',
        [r.userId, JSON.stringify(r.data)],
      );
    }
  }
  await syncJsonRows(tx, 'mufa_groups', 'id', db.groups || [], (g) => g.id);
  await syncJsonRows(tx, 'mufa_reset_tokens', 'id', db.resetTokens || [], (t) => t.id, (t) => colsOf([['email', t.email || null]]));
  // attempts: tiny, pruned hourly — replace wholesale
  await tx.query('DELETE FROM mufa_attempts');
  for (const a of db.resetAttempts || []) {
    await tx.query('INSERT INTO mufa_attempts (key, at) VALUES ($1, $2) ON CONFLICT (key, at) DO NOTHING', [a.key, a.at]);
  }
  await syncJsonRows(tx, 'mufa_reports', 'id', db.reports || [], (r) => r.id);
  await syncJsonRows(tx, 'mufa_announcements', 'id', db.announcements || [], (a) => a.id);
  {
    const ids = Object.keys(db.blocks || {});
    if (ids.length === 0) await tx.query('DELETE FROM mufa_blocks');
    else await tx.query('DELETE FROM mufa_blocks WHERE NOT (user_id = ANY($1::text[]))', [ids]);
    for (const [userId, arr] of Object.entries(db.blocks || {})) {
      await tx.query(
        'INSERT INTO mufa_blocks (user_id, data) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data',
        [userId, JSON.stringify(arr)],
      );
    }
  }
  // Admin video overrides: a small top-level map kept in mufa_meta.
  await tx.query(
    "INSERT INTO mufa_meta (k, v) VALUES ('videoOverrides', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v",
    [JSON.stringify(db.videoOverrides || {})],
  );
}

// Test hook: pg-mem may not implement advisory locks; production always
// takes the lock, tests may skip it explicitly.
async function takeAdvisoryLock(tx) {
  if (process.env.MUFA_PG_NO_ADVISORY === '1') return;
  await tx.query('SELECT pg_advisory_xact_lock($1)', [ADVISORY_KEY]);
}

// One-time, all-or-nothing import of the existing Blob document into
// Postgres. Idempotent: a marker row in mufa_meta, re-checked INSIDE the
// advisory lock, means a crash mid-way simply retries on the next load.
let migrateTried = false;
async function maybeAutoMigrate() {
  if (migrateTried) return;
  migrateTried = true;
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await takeAdvisoryLock(client);
    const marker = await client.query(`SELECT v FROM mufa_meta WHERE k = 'migratedFromBlobAt'`);
    if (marker.rows.length > 0) {
      await client.query('COMMIT');
      return;
    }
    if (blobConfigured()) {
      const doc = await loadBlobDocRaw();
      if (doc && Array.isArray(doc.users)) {
        const db = { ..._emptyDb(), ...doc };
        await persistAll(client, db);
        console.log(`mufa: migrated Blob database into Postgres (${db.users.length} users, ${db.groups.length} groups)`);
      }
    }
    await client.query(`INSERT INTO mufa_meta (k, v) VALUES ('migratedFromBlobAt', $1) ON CONFLICT (k) DO NOTHING`, [JSON.stringify(new Date().toISOString())]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    migrateTried = false; // retry on next request
    throw e;
  } finally {
    client.release();
  }
}

async function ready() {
  if (!neonConfigured()) throw new StorageNotConfigured();
  await ensureSchema();
  await maybeAutoMigrate();
}

export async function neonLoadDb() {
  await ready();
  const now = Date.now();
  if (cache && now - cacheAt < CACHE_TTL_MS) return cache;
  cache = await loadAll(getPool());
  cacheAt = now;
  return cache;
}

export async function neonSaveDb(db) {
  await ready();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await takeAdvisoryLock(client);
    await persistAll(client, db);
    await client.query('COMMIT');
    cache = db;
    cacheAt = Date.now();
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// Read-modify-write inside one transaction behind the advisory lock:
// concurrent requests, even on different serverless instances, cannot
// overwrite each other's changes.
export async function neonMutateDb(fn) {
  await ready();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await takeAdvisoryLock(client);
    const db = await loadAll(client);
    const out = await fn(db);
    await persistAll(client, db);
    await client.query('COMMIT');
    cache = db;
    cacheAt = Date.now();
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
