// Serves the Ms. Carter GLB (Microsoft Rocketbox "Female_Adult_07", MIT)
// at /models/ms-carter.glb (see the rewrite in next.config.js).
// The 2.1 MB file is shipped as 24 static parts under /models/parts/
// and reassembled here, because a single 1.9 MB file cannot be uploaded
// through the available deploy tooling in one piece. The response is
// cached by the CDN (immutable, 1 year), so this only runs on first hit.
export const dynamic = 'force-dynamic';
const PART_COUNT = 24;
export async function GET(req) {
  try {
    const origin = new URL(req.url).origin;
    const parts = await Promise.all(
      Array.from({ length: PART_COUNT }, (_, i) =>
        fetch(`${origin}/models/parts/ms-carter.part${String(i).padStart(2, '0')}.bin`).then((r) => {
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
