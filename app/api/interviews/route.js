import { summarizeModality } from '../../lib/attempt';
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
    const { subject, answers, type, difficulty } = await req.json();
    if (!subject) return Response.json({ error: 'subject_required' }, { status: 400 });
    const ivType = ['teaching', 'scholarship', 'university', 'ielts'].includes(type) ? type : 'teaching';
    const ivDifficulty = difficulty === 'challenging' ? 'challenging' : 'standard';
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
    for (const a of scored) {
      const ph = a.phase || 'General';
      if (!byPhase[ph]) byPhase[ph] = [];
      byPhase[ph].push(a.score);
    }
    for (const ph of Object.keys(byPhase)) byPhase[ph] = Math.round(byPhase[ph].reduce((s, v) => s + v, 0) / byPhase[ph].length);
    const mean = (k) => {
      const vals = scored.map((a) => a[k]).filter((v) => typeof v === 'number');
      return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : null;
    };
    const skills = { pronunciation: mean('pronunciation'), fluency: mean('fluency'), grammar: mean('grammar'), vocabulary: mean('vocabulary'), confidence: null };
    // Confidence: not how GOOD the English is (the other scores cover
    // that) but how the answers were DELIVERED — solid length, no
    // skipped questions, few hesitation fillers. Typed and voice both
    // get it; only pronunciation needs real speech.
    {
      const words = scored.map((a) => (a.answer || '').split(/\s+/).filter(Boolean).length);
      const skipped = scored.filter((a) => !(a.answer || '').trim()).length;
      const fillers = scored.reduce((n, a) => n + ((a.answer || '').toLowerCase().match(/\b(um+|uh+|er+|hmm+)\b/g) || []).length, 0);
      const avgWords = words.length ? words.reduce((x, y) => x + y, 0) / words.length : 0;
      let delivery = 100;
      delivery -= Math.min(60, Math.max(0, (22 - avgWords) * 4)); // thin answers shake confidence
      delivery -= skipped * 25; // an unanswered question is the biggest tell
      delivery -= Math.min(20, fillers * 3); // hesitation fillers
      // Blend with content quality so confidence never reads high next
      // to low answer scores: 40% delivery, 60% how the answers scored.
      const contentScores = ['fluency', 'grammar', 'vocabulary', 'pronunciation']
        .map((k) => skills[k])
        .filter((v) => typeof v === 'number');
      const content = contentScores.length ? contentScores.reduce((x, y) => x + y, 0) / contentScores.length : delivery;
      skills.confidence = Math.min(95, Math.max(0, Math.round(delivery * 0.4 + content * 0.6)));
    }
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
      const r = { id: `iv_${Date.now()}`, subject, type: ivType, difficulty: ivDifficulty, overall, skills, perPhase: byPhase, tips, answers: scored, at: new Date().toISOString() };
      p.interviews.unshift(r);
      awardXp(p, Math.round(overall / 10), { type: 'interview', modality: summarizeModality(scored.filter(a => a.answer.trim()).map(a => a.via)), level: null, skill: 'Interview', score: overall, detail: { subject } });
      return r;
    });
    return Response.json({ interview: saved });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}

// Save the subject-quiz result and the final evaluation (60% interview, 40% quiz).
export async function PATCH(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const { id, correct, total, subject } = await req.json();
    const c = Number(correct), t = Number(total);
    if (!id || !Number.isFinite(c) || !Number.isFinite(t) || t < 1 || t > 30 || c < 0 || c > t) return Response.json({ error: 'bad_request' }, { status: 400 });
    const saved = await mutateDb(async (db) => {
      const p = ensureProgress(db, auth.user.id);
      const r = (p.interviews || []).find((x) => x.id === id);
      if (!r) return null;
      const pct = Math.round((c / t) * 100);
      r.quiz = { correct: c, total: t, pct, subject: String(subject || '').slice(0, 40) };
      r.final = Math.round(r.overall * 0.6 + pct * 0.4);
      return r;
    });
    if (!saved) return Response.json({ error: 'not_found' }, { status: 404 });
    return Response.json({ interview: saved });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
