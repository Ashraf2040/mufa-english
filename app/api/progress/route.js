import { requireUser, isStorageError, storageErrorResponse } from '../../lib/auth';
import { mutateDb, ensureProgress, awardXp, maybeUnlockCertificate, levelStats } from '../../lib/db';
import { LESSONS } from '../../data/content';
import { assessAnswer, scorePronunciation } from '../../lib/assess';
import { PRON_STAGES } from '../../data/content';
import { checkScoringRate } from '../../lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const p = ensureProgress(auth.db, auth.user.id);
    return Response.json({ progress: p });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const lim = checkScoringRate(auth.user.id);
    if (!lim.allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many scores in a short time — please slow down and try again in a minute.' }, { status: 429 });
    const body = await req.json();
    const { type, level, skill, score, detail } = body || {};
    if (!['lesson', 'pron', 'live', 'interview', 'coach'].includes(type)) return Response.json({ error: 'invalid_type' }, { status: 400 });

    // Scores are NEVER trusted from the client. Each type is re-scored
    // server-side from the raw answers, so a wrong answer can never
    // become 100/100 and XP can never be inflated.
    let s = 0;
    let xp = 0;
    let serverDetail = detail || {};
    if (type === 'lesson') {
      const lesson = LESSONS.find((l) => l.id === detail?.lessonId);
      if (!lesson) return Response.json({ error: 'invalid_lesson' }, { status: 400 });
      const answers = detail?.answers;
      if (!Array.isArray(answers) || answers.length !== lesson.questions.length) {
        return Response.json({ error: 'answers_required' }, { status: 400 });
      }
      const correct = answers.filter((a, i) => a === lesson.questions[i].answer).length;
      s = Math.round((correct / lesson.questions.length) * 100);
      xp = correct * 10; // 10 XP per correct answer, nothing for wrong ones
      serverDetail = { ...detail, correct, total: lesson.questions.length };
    } else if (type === 'coach') {
      // Re-score the typed/spoken answer server-side (content only for
      // typed answers; pronunciation only for real speech).
      const a = assessAnswer(detail?.answer || '', detail?.question || '', detail?.model || '', detail?.via === 'voice' ? 'voice' : 'typed', detail?.confidence);
      s = a.overall;
      xp = Math.round(s / 10);
      serverDetail = { ...detail, cefr: a.cefr, rough: a.rough, gibberish: a.gibberish, words: a.words };
    } else if (type === 'pron') {
      // Pronunciation Level-Up is NEVER trusted from the client: the
      // score is recomputed server-side from the raw transcript the
      // microphone actually heard, against the stage's target sentence.
      // A client sending score: 100 with no transcript gets nothing.
      const stageNum = Number(detail?.stage);
      const stage = PRON_STAGES.find((s) => s.stage === stageNum);
      if (!stage) return Response.json({ error: 'invalid_stage' }, { status: 400 });
      const recomputed = scorePronunciation(detail?.transcript || '', stage.text);
      if (recomputed === null) {
        return Response.json({ error: 'pronunciation_evidence_required', message: 'No speech was heard — speak the sentence into the microphone first.' }, { status: 400 });
      }
      s = recomputed;
      xp = s >= 70 ? 20 : 5;
      serverDetail = { ...detail, score: s, transcript: String(detail.transcript || '').slice(0, 300) };
    } else if (type === 'live') {
      // Live Talk score is participation: lines practised / your lines.
      // Recomputed from the raw counts, never from a client-sent score.
      const answered = Math.max(0, Math.round(Number(detail?.answered) || 0));
      const total = Math.max(0, Math.round(Number(detail?.total) || 0));
      if (total > 0) {
        s = Math.round((Math.min(answered, total) / total) * 100);
        xp = Math.min(answered, total) * 10;
      } else {
        s = 0;
        xp = 0;
      }
      serverDetail = { ...detail, answered, total };
    } else if (type === 'interview') {
      // Interviews must go through /api/interviews, which re-scores every
      // answer from the raw text. This path accepts no client score at all.
      return Response.json({ error: 'use_interviews_api', message: 'Interviews are scored through the interview endpoint.' }, { status: 400 });
    }

    const result = await mutateDb(async (db) => {
      const p = ensureProgress(db, auth.user.id);
      if (type === 'lesson' && level && skill) p.lessons[`${level}:${skill}:${detail?.lessonId || ''}`] = s;
      if (type === 'pron' && detail?.stage) p.pronStages[String(detail.stage)] = Math.max(p.pronStages[String(detail.stage)] || 0, s);
      awardXp(p, xp, { type, level: level || null, skill: skill || null, score: s, detail: serverDetail || null });
      const cert = level ? maybeUnlockCertificate(p, level) : null;
      return { progress: p, certificate: cert, score: s, xp, levelStats: level ? levelStats(p, level) : null };
    });
    return Response.json(result);
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
