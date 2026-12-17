import { classifyAttempt, summarizeModality } from '../../lib/attempt';
import { requireUser, isStorageError, storageErrorResponse } from '../../lib/auth';
import { mutateDb, ensureProgress, awardXp, maybeUnlockCertificate, levelStats, isGroupMember } from '../../lib/db';
import { LESSONS } from '../../data/content';
import { assessAnswer, scorePronunciation } from '../../lib/assess';
import { PRON_STAGES } from '../../data/content';
import { getQuiz } from '../../data/quickChecks';
import { scorePlacement } from '../../data/placement';
import { scoreHeard } from '../../lib/speakScore';
import { SOUNDS } from '../../data/phonics44';
import { PATTERNS } from '../../data/wordPatterns';
import { checkScoringRate } from '../../lib/ratelimit';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const p = ensureProgress(auth.db, auth.user.id);
    const groupMessageCount = auth.db.groups.filter(g => isGroupMember(g, auth.user.id))
      .reduce((max, g) => Math.max(max, (g.messages || []).filter(m => m.userId === auth.user.id).length), 0);
    return Response.json({ progress: { ...p, groupMessageCount } });
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
export async function POST(req) {
  try {
    const auth = await requireUser();
    if (!auth) return Response.json({ error: 'unauthorized' }, { status: 401 });
    const lim = checkScoringRate(auth.user.id);
    if (!lim.allowed) return Response.json({ error: 'too_many_attempts', message: 'Too many scores in a short time — please slow down and try again in a minute.' }, { status: 429 });
    const body = await req.json();
    const { type, detail } = body || {};
    if (!['lesson', 'pron', 'live', 'interview', 'coach', 'check', 'placement', 'speak'].includes(type)) return Response.json({ error: 'invalid_type' }, { status: 400 });

    // Scores are NEVER trusted from the client. Each type is re-scored
    // server-side from the raw answers, so a wrong answer can never
    // become 100/100 and XP can never be inflated.
    let level = body?.level;
    let skill;
    let modality;
    let s = 0;
    let xp = 0;
    let serverDetail = detail || {};
    if (type === 'lesson') {
      const lesson = LESSONS.find((l) => l.id === detail?.lessonId);
      if (!lesson) return Response.json({ error: 'invalid_lesson' }, { status: 400 });
      ({ level, skill } = lesson);
      const answers = detail?.answers;
      if (!Array.isArray(answers) || answers.length !== lesson.questions.length) {
        return Response.json({ error: 'answers_required' }, { status: 400 });
      }
      const correct = answers.filter((a, i) => a === lesson.questions[i].answer).length;
      s = Math.round((correct / lesson.questions.length) * 100);
      xp = correct * 10; // 10 XP per correct answer, nothing for wrong ones
      serverDetail = { ...detail, correct, total: lesson.questions.length };
    } else if (type === 'check') {
      // Quick checks (Phonics sounds, Grammar rules): re-scored on the server from the same question builder.
      const kind = String(detail?.kind || ''); const id = String(detail?.id || '');
      const quiz = getQuiz(kind, id);
      const answers = detail?.answers;
      if (!quiz || !Array.isArray(answers) || answers.length !== quiz.length) return Response.json({ error: 'invalid_check' }, { status: 400 });
      const correct = answers.filter((a, i) => a === quiz[i].answer).length;
      s = Math.round((correct / quiz.length) * 100);
      xp = correct * 3;
      serverDetail = { kind, id, title: String(detail?.title || '').slice(0, 80), correct, total: quiz.length };
    } else if (type === 'speak') {
      // Say-it practice: the target word must belong to that sound or pattern; the score is recomputed from what the browser heard.
      const kind = String(detail?.kind || ''); const id = String(detail?.id || ''); const word = String(detail?.word || '');
      const list = kind === 'phonics' ? SOUNDS.find((x) => x.sym === id)?.words : kind === 'pattern' ? PATTERNS.find((x) => x.id === id)?.words : null;
      if (!list || !list.includes(word)) return Response.json({ error: 'invalid_word' }, { status: 400 });
      const heard = Array.isArray(detail?.heard) ? detail.heard.slice(0, 5).map((x) => String(x).slice(0, 80)) : [];
      if (!heard.some(t => /[a-z]/i.test(t))) return Response.json({ error: 'no_speech', message: 'No speech was heard.' }, { status: 400 });
      const r = scoreHeard(word, heard);
      s = r.score; xp = s >= 90 ? 3 : s >= 50 ? 1 : 0;
      serverDetail = { kind, id, word, heard: r.heard, title: String(detail?.title || '').slice(0, 80), score: s };
    } else if (type === 'placement') {
      const ans = Array.isArray(detail?.answers) ? detail.answers.slice(0, 40).map((a) => ({ id: String(a?.id || ''), a: Number(a?.a), heard: Array.isArray(a?.heard) ? a.heard.slice(0, 5).map((x) => String(x).slice(0, 120)) : [] })) : [];
      const r = scorePlacement(ans);
      if (r.n < 8) return Response.json({ error: 'too_few', message: 'Answer at least 8 questions so I can place you.' }, { status: 400 });
      s = Math.round((r.correct / r.n) * 100);
      xp = 20;
      serverDetail = { level: r.level, n: r.n, correct: r.correct, skills: r.skills, skillLevels: r.skillLevels, capped: r.capped, listeningTested: r.listeningTested, speakingTested: r.speakingTested };
    } else if (type === 'coach') {
      // Re-score the typed/spoken answer server-side (content only for
      // typed answers; pronunciation only for real speech).
      const a = assessAnswer(detail?.answer || '', detail?.question || '', detail?.model || '', detail?.via === 'voice' ? 'voice' : 'typed', detail?.confidence);
      modality = a.mode;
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
      modality = summarizeModality(Array.isArray(detail?.modalities) ? detail.modalities.slice(0, 30) : []);
      serverDetail = { ...detail, answered, total };
    } else if (type === 'interview') {
      // Interviews must go through /api/interviews, which re-scores every
      // answer from the raw text. This path accepts no client score at all.
      return Response.json({ error: 'use_interviews_api', message: 'Interviews are scored through the interview endpoint.' }, { status: 400 });
    }

    const result = await mutateDb(async (db) => {
      const p = ensureProgress(db, auth.user.id);
      if (type === 'lesson' && level && skill) p.lessons[`${level}:${skill}:${detail?.lessonId || ''}`] = s;
      if (type === 'placement') { const first = !p.placement; if (!first) xp = 0; p.placement = { level: serverDetail.level, at: new Date().toISOString(), skills: serverDetail.skills, skillLevels: serverDetail.skillLevels, n: serverDetail.n, correct: serverDetail.correct, capped: !!serverDetail.capped, listeningTested: serverDetail.listeningTested, speakingTested: !!serverDetail.speakingTested, history: [...((p.placement && p.placement.history) || []), { level: serverDetail.level, at: new Date().toISOString() }].slice(-10) }; }
      if (type === 'speak') {
        p.speak = p.speak || {}; const key = `${serverDetail.kind}:${serverDetail.id}:${serverDetail.word}`;
        const prev = typeof p.speak[key] === 'number' ? p.speak[key] : -1;
        xp = s > prev ? xp : 0; p.speak[key] = Math.max(prev, s); serverDetail.best = p.speak[key];
      }
      if (type === 'check') {
        p.checks = p.checks || {};
        const key = `${serverDetail.kind}:${serverDetail.id}`;
        const prev = p.checks[key];
        const best = Math.max(typeof prev === 'number' ? prev : -1, s);
        xp = s > (typeof prev === 'number' ? prev : -1) ? xp : 0; // XP only when you beat your best, so repeats cannot farm points
        p.checks[key] = best;
      }
      if (type === 'pron' && detail?.stage) p.pronStages[String(detail.stage)] = Math.max(p.pronStages[String(detail.stage)] || 0, s);
      const entry = { type, level: level || null, skill, modality, score: s, detail: serverDetail };
      awardXp(p, xp, { ...entry, ...classifyAttempt(entry) });
      const cert = level ? maybeUnlockCertificate(p, level) : null;
      return { progress: p, certificate: cert, score: s, best: type === 'speak' ? serverDetail.best : undefined, xp, levelStats: level ? levelStats(p, level) : null };
    });
    return Response.json(result);
  } catch (e) { if (isStorageError(e)) return storageErrorResponse(); return Response.json({ error: 'server_error' }, { status: 500 }); }
}
