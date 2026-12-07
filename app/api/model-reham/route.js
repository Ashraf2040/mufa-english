// Serves the Reham GLB (Microsoft Rocketbox "Female_Adult_15", MIT)
// at /models/reham.glb (see the rewrite in next.config.js).
// The ~1.11 MB file is shipped as 15 static parts under /models/parts/
// and reassembled here, because a single file cannot be uploaded
// through the available deploy tooling in one piece. Same pattern as
// the Ms. Carter model (/api/model). The response is cached by the CDN
// (immutable, 1 year), so this only runs on first hit.
// PART_COUNT must match the number of reham.partNN.bin files.
export const dynamic = 'force-dynamic';
const PART_COUNT = 15;
export async function GET(req) {
  try {
    const origin = new URL(req.url).origin;
    const parts = await Promise.all(
      Array.from({ length: PART_COUNT }, (_, i) =>
        fetch(`${origin}/models/parts/reham.part${String(i).padStart(2, '0')}.bin`).then((r) => {
          if (!r.ok) throw new Error(`part ${i} failed: ${r.status}`);
          return r.arrayBuffer();
        }),
      ),
    );
    const total = parts.reduce((a, p) => a + p.byteLength, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { out.set(new Uint8Array(p), off); off += p.byteLength; }
    return new Response(out, {
      headers: {
        'Content-Type': 'model/gltf-binary',
        'Content-Length': String(total),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (e) {
    return Response.json({ error: 'model_unavailable' }, { status: 502 });
  }
}
