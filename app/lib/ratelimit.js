// In-memory rate limiting (free fallback — no Upstash/Redis account exists).
// Serverless instances each keep their own counters, so this is a
// best-effort guard, not a distributed limiter; it still stops casual
// abuse from a single connection. Keys are pruned on every check.
const buckets = new Map(); // key -> [timestamps]
function prune(key, windowMs) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  buckets.set(key, arr);
  return arr;
}
export function checkRateLimit(key, max, windowMs) {
  const arr = prune(key, windowMs);
  if (arr.length >= max) return { allowed: false, remaining: 0 };
  arr.push(Date.now());
  buckets.set(key, arr);
  return { allowed: true, remaining: max - arr.length };
}
// Record a failed login only (successful logins do not count).
export function checkFailedLogins(ip, email) {
  return checkRateLimit(`login:${ip}:${String(email || '').toLowerCase()}`, 5, 10 * 60 * 1000);
}
export function checkChatRate(userId) {
  return checkRateLimit(`chat:${userId}`, 60, 60 * 1000);
}
export function checkScoringRate(userId) {
  return checkRateLimit(`score:${userId}`, 60, 60 * 1000);
}
