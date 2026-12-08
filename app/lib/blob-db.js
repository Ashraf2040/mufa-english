// Blob-backed JSON database for MUFA English — the ORIGINAL storage
// engine, kept intact as the automatic fallback when no Postgres
// (Neon) connection string is configured. Single document
// `mufa-db.json` in a private Vercel Blob store.
// Auth: Vercel OIDC is automatic on Vercel when BLOB_STORE_ID is set —
// no token is hardcoded or invented here.
// If BLOB_STORE_ID is missing, every DB call throws a
// StorageNotConfigured error, which API routes translate into
// { error: 'storage_not_configured' }.
import { get, put } from '@vercel/blob';

const PATHNAME = 'mufa-db.json';

export class StorageNotConfigured extends Error {
  constructor() {
    super('storage_not_configured');
    this.code = 'storage_not_configured';
  }
}

export function blobConfigured() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

// Read the raw stored JSON document (or null when there is none yet).
// Used by the Neon migration importer.
export async function loadBlobDocRaw() {
  if (!blobConfigured()) return null;
  let result = null;
  try {
    result = await get(PATHNAME, { access: 'private', useCache: false });
  } catch (e) {
    if (e && (e.name === 'BlobNotFoundError' || /not found/i.test(e.message || ''))) return null;
    throw e;
  }
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  try {
    return JSON.parse(text || '{}');
  } catch {
    return null;
  }
}

// In-memory cache so a burst of requests does not re-download the doc.
// A module-level promise lock serialises writes to avoid lost updates.
let cache = null;
let cacheAt = 0;
let writeLock = Promise.resolve();
const CACHE_TTL_MS = 5000;

// emptyDb / normaliseRoles / seedAdminRoles are injected by db.js to
// avoid a circular import (db.js owns the document shape).
let _emptyDb = null;
let _afterLoad = null;
export function _bindShape(emptyDbFn, afterLoadFn) {
  _emptyDb = emptyDbFn;
  _afterLoad = afterLoadFn;
}

export async function blobLoadDb() {
  if (!blobConfigured()) throw new StorageNotConfigured();
  const now = Date.now();
  if (cache && now - cacheAt < CACHE_TTL_MS) return cache;
  const parsed = await loadBlobDocRaw();
  cache = { ..._emptyDb(), ...(parsed || {}) };
  // Admin bootstrap: runs only while no admin exists yet, and only
  // sets `role` on the owner's existing accounts. It applies in
  // memory here (effective immediately) and is persisted by the next
  // normal save; it re-applies on every load until it persists, so
  // it can never be lost by a cold start.
  if (_afterLoad) _afterLoad(cache);
  cacheAt = now;
  return cache;
}

export async function blobSaveDb(db) {
  if (!blobConfigured()) throw new StorageNotConfigured();
  // Serialise writes through a promise chain (lock).
  const run = writeLock.then(async () => {
    const body = JSON.stringify(db);
    await put(PATHNAME, body, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    cache = db;
    cacheAt = Date.now();
  });
  // Keep the chain alive even if one write fails.
  writeLock = run.catch(() => {});
  return run;
}

// Run a read-modify-write inside the lock so concurrent requests
// cannot overwrite each other's changes.
export async function blobMutateDb(fn) {
  if (!blobConfigured()) throw new StorageNotConfigured();
  const run = writeLock.then(async () => {
    cache = null;
    const db = await blobLoadDb();
    const out = await fn(db);
    await put(PATHNAME, JSON.stringify(db), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    cache = db;
    cacheAt = Date.now();
    return out;
  });
  writeLock = run.catch(() => {});
  return run;
}
