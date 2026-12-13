import { get } from '@vercel/blob';
import { requireUser } from '../../../../../lib/auth';
import { canUseIeltsAi, ieltsNoStore, ieltsWorkerPolicy } from '../../../../../lib/ieltsAccess';
import { ieltsAssetTypes } from '../../../../../lib/ielts-private/assetTypes';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const blocked = () => new Response(null, { status: 404, headers: ieltsNoStore });

export async function GET(request, { params }) {
  try {
    if (!canUseIeltsAi((await requireUser())?.user)) return blocked();
    const key = (await params).key.join('/');
    const type = ieltsAssetTypes[key];
    if (!type) return blocked();
    const result = await get(`mufa-ielts-ai/v1/${key}`, { access: 'private', abortSignal: request.signal, headers: { 'accept-encoding': 'identity' } });
    if (!result?.stream || result.statusCode !== 200) return blocked();
    const headers = { ...ieltsNoStore, 'Content-Type': type };
    if (key === 'speaking-worker.mjs') headers['Content-Security-Policy'] = ieltsWorkerPolicy;
    return new Response(result.stream, { headers });
  } catch {
    return new Response(null, { status: 503, headers: ieltsNoStore });
  }
}
