#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export MUFA_FIXTURE_PORT="${MUFA_FIXTURE_PORT:-3217}"
log=$(mktemp)
[[ -f .ielts-ai-staging/v1/speaking-worker.mjs ]] || { echo "Stage the assets first."; exit 1; }
export BLOB_READ_WRITE_TOKEN=vercel_blob_rw_fixture_demo
unset DATABASE_URL POSTGRES_URL NEON_DATABASE_URL BLOB_STORE_ID VERCEL_OIDC_TOKEN
NEXT_TELEMETRY_DISABLED=1 node -r ./scripts/ielts-ai/fixture-intercept.cjs node_modules/next/dist/bin/next start --hostname localhost --port "$MUFA_FIXTURE_PORT" >"$log" 2>&1 &
srv=$!
trap 'kill "$srv" 2>/dev/null || true; wait "$srv" 2>/dev/null || true; rm -f "$log"' EXIT
for i in $(seq 1 10); do curl -fsS --max-time 1 -o /dev/null "http://localhost:$MUFA_FIXTURE_PORT/api/ielts/access" && break; sleep 1; done
kill -0 "$srv"
node scripts/ielts-ai/verify-gate.cjs || { tail -20 "$log"; exit 1; }
