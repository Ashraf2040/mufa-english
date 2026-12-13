import { requireUser } from '../../../lib/auth';
import { canUseIeltsAi, ieltsNoStore } from '../../../lib/ieltsAccess';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  let enabled = false;
  try { enabled = canUseIeltsAi((await requireUser())?.user); } catch { /* fail closed */ }
  return Response.json({ enabled }, { headers: ieltsNoStore });
}
