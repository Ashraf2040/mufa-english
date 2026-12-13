import { randomBytes, randomInt } from 'node:crypto';
import { requireUser } from '../../../lib/auth';
import { getMeetingPool, neonConfigured } from '../../../lib/neon-db';
import { checkRateLimit } from '../../../lib/ratelimit';
import { isValidRoomCode } from '../../../lib/safety';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const headers = { 'Cache-Control': 'no-store' };
const json = (body, status = 200) => Response.json(body, { status, headers });
let schema;
function meetingPool() {
  const pool = getMeetingPool();
  schema ||= pool.query(`CREATE TABLE IF NOT EXISTS mufa_live_rooms (
    code text PRIMARY KEY, owner_id text NOT NULL, peer_id text, verifier text,
    active_until timestamptz, expires_at timestamptz NOT NULL
  )`).catch((err) => { schema = null; throw err; });
  return schema.then(() => pool);
}

export async function GET(req) {
  const code = new URL(req.url).searchParams.get('code');
  if (!isValidRoomCode(code)) return json({ error: 'invalid_code' }, 400);
  if (!neonConfigured()) return json({ error: 'rooms_unavailable' }, 503);
  try {
    const pool = await meetingPool();
    const { rows } = await pool.query(`SELECT peer_id, verifier FROM mufa_live_rooms
      WHERE code=$1 AND active_until > NOW() AND expires_at > NOW()`, [code]);
    return rows[0] ? json({ peerId: rows[0].peer_id, verifier: rows[0].verifier }) : json({ error: 'host_offline' }, 404);
  } catch { return json({ error: 'rooms_unavailable' }, 503); }
}

export async function POST(req) {
  if (req.headers.get('sec-fetch-site') === 'cross-site' || !req.headers.get('content-type')?.startsWith('application/json')) {
    return json({ error: 'invalid_request' }, 403);
  }
  if (!neonConfigured()) return json({ error: 'rooms_unavailable' }, 503);
  try {
    const auth = await requireUser();
    if (!auth) return json({ error: 'sign_in_first' }, 401);
    if (!checkRateLimit(`live-host:${auth.user.id}`, 60, 60_000).allowed) return json({ error: 'slow_down' }, 429);
    const { action, code, peerId, verifier } = await req.json();
    const pool = await meetingPool();
    const owner = auth.user.id;
    if (action === 'create') {
      await pool.query('DELETE FROM mufa_live_rooms WHERE expires_at <= NOW()');
      for (let i = 0; i < 5; i++) {
        const next = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
        const { rowCount } = await pool.query(`INSERT INTO mufa_live_rooms (code, owner_id, expires_at)
          SELECT $1, $2, NOW() + interval '12 hours' WHERE
          (SELECT count(*) FROM mufa_live_rooms WHERE owner_id=$2 AND expires_at > NOW()) < 20
          ON CONFLICT DO NOTHING`, [next, owner]);
        if (rowCount) return json({ code: next });
      }
      return json({ error: 'room_limit' }, 429);
    }
    if (!isValidRoomCode(code)) return json({ error: 'invalid_code' }, 400);
    let result;
    if (action === 'start' && typeof verifier === 'string' && /^[A-Za-z0-9+/]{87}=$/.test(verifier)) {
      const next = `mufa-${randomBytes(24).toString('hex')}`;
      result = await pool.query(`UPDATE mufa_live_rooms SET peer_id=$3, verifier=$4, active_until=NULL
        WHERE code=$1 AND owner_id=$2 AND expires_at > NOW() RETURNING peer_id`, [code, owner, next, verifier]);
    } else if ((action === 'heartbeat' || action === 'stop') && /^mufa-[a-f0-9]{48}$/.test(peerId || '')) {
      result = await pool.query(`UPDATE mufa_live_rooms SET active_until=${action === 'stop' ? 'NULL' : "NOW() + interval '90 seconds'"}
        WHERE code=$1 AND owner_id=$2 AND peer_id=$3 AND expires_at > NOW() RETURNING peer_id`, [code, owner, peerId]);
    } else return json({ error: 'invalid_request' }, 400);
    return result.rows[0] ? json({ peerId: result.rows[0].peer_id }) : json({ error: 'host_not_authorized' }, 403);
  } catch { return json({ error: 'rooms_unavailable' }, 503); }
}
