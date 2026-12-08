import { requireUser, isStorageError, storageErrorResponse } from '../../lib/auth';
import { mutateDb, ensureProgress, awardXp } from '../../lib/db';
import { assessInterviewAnswer } from '../../lib/assess';
import { checkScoringRate } from '../../lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const p = ensureProgress(auth.db, auth.user.id);
    return Response.json({ interviews: p.interviews || [] });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { subject, answers } = await req.json();
    if (!subject) return Response.json({ error: 'subject_required' }, { status: 400 });
    if (!Array.isArray(answers) || answers.length === 0) {
      return Response.json({ error: 'answers_required', message: 'Please answer the interview questions first.' }, { status: 400 });
    }
    // Scoring is the heaviest free endpoint — cap it per user.
    const lim = checkScoringRate(auth.user.id);
    if (!lim.allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many interviews scored in a short time — please wait a minute and try again.' }, { status: 429 });
    // Re-score every answer server-side, from the raw text.
    // Typed answers are scored on content only (no pronunciation);
    // pronunciation is only scored for answers given by voice.
    // A repeated answer scores near 0 for the repeats.
    const previous = [];
    const scored = answers.map((a) => {
      const r = assessInterviewAnswer(a.answer || '', a.q || '', a.model || '', a.via === 'voice' ? 'voice' : 'typed', previous);
      previous.push(a.answer || '');
      return { q: a.q, phase: a.phase, answer: (a.answer || '').slice(0, 500), via: a.via === 'voice' ? 'voice' : 'typed', score: r.overall, pronunciation: r.pronunciation, grammar: r.grammar, vocabulary: r.vocabulary, fluency: r.fluency, content: r.content, repeated: !!r.repeated, gibberish: !!r.gibberish };
    });
    const overall = Math.round(scored.reduce((s, a) => s + a.score, 0) / scored.length);
    const byPhase = {};
    for (const ph of ['About You', 'Methods & Strategies', 'Subject Knowledge', 'Your Questions']) {
      const items = scored.filter((a) => a.phase === ph);
      byPhase[ph] = items.length ? Math.round(items.reduce((s, a) => s + a.score, 0) / items.length) : 0;
    }
    const mean = (k) => {
      const vals = scored.map((a) => a[k]).filter((v) => typeof v === 'number');
      return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : null;
    };
    const skills = { pronunciation: mean('pronunciation'), fluency: mean('fluency'), grammar: mean('grammar'), vocabulary: mean('vocabulary') };
    const tips = [
      'Open with a confident summary of who you are and what you bring.',
      'Always give an example: a real lesson, a real student, a real result.',
      'End your answers with what the student gained — schools hire impact.',
      'Prepare 2–3 questions for the school: it shows genuine interest.',
    ];
    if (scored.some((a) => a.repeated)) tips.unshift('You repeated the same answer for more than one question — give each question its own answer and example.');
    if (scored.some((a) => a.gibberish)) tips.unshift('Some answers did not read as English — answer in full, real sentences.');
    const saved = await mutateDb(async (db) => {
      const p = ensureProgress(db, auth.user.id);
      const r = { id: `iv_${Date.now()}`, subject, overall, skills, perPhase: byPhase, tips, answers: scored, at: new Date().toISOString() };
      p.interviews.unshift(r);
      awardXp(p, Math.round(overall / 10), { type: 'interview', level: null, skill: 'Interview', score: overall, detail: { subject } });
      return r;
    });
    return Response.json({ interview: saved });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
