// Personalization — address the learner by their own first name.
//
// WHERE IT APPLIES (display layer only):
//   - Reham's greetings, feedback headings and tips ("Good start, Youssef!")
//   - Coach / Live Talk / call-room replies from Reham
//   - Group welcome messages (server-side, via firstName(auth.user))
//   - The "You" speaker label in lesson dialogues, Live Talk lines and
//     role-plays — shown as the learner's first name at render time only
//   - The interview greeting and the candidate seat in the 2D scene
//   - The Home greeting ("Hi Youssef!")
//
// WHERE IT DELIBERATELY DOES NOT APPLY (safety rule — never a blind
// find-and-replace inside lesson content):
//   - Quiz questions, answer options and correct answers are never changed
//   - Lesson script TEXT is never rewritten — only the "You" speaker label
//     is swapped at display time; named characters inside scripts
//     (Sara, Omar, Karim, Reham herself, ...) stay exactly as written
//   - Server scoring, certificates (full name stays on certificates),
//     progress keys and stored data are untouched
//   - Group join messages keep the member's full name (identification)
//
// If the learner edits their display name (My account), the new name is
// saved on the account and firstName() picks it up on the next render —
// nothing is cached, so it takes effect immediately everywhere.
export function firstName(user) {
  const raw = (user && typeof user.name === 'string' ? user.name : '').trim();
  if (raw) {
    const first = raw.split(/\s+/)[0].replace(/[^A-Za-zÀ-ÿ'’-]/g, '');
    if (first.length >= 2) return first[0].toUpperCase() + first.slice(1);
  }
  const email = (user && typeof user.email === 'string' ? user.email : '').trim();
  if (email) {
    const local = email.split('@')[0] || '';
    // Keep only the leading letters (drops handles like m_a199025 / ashrafflefl2030).
    const letters = (local.match(/^[A-Za-zÀ-ÿ]+/) || [''])[0];
    if (letters.length >= 2) return letters[0].toUpperCase() + letters.slice(1).toLowerCase();
  }
  return 'friend';
}

// Display label for a dialogue speaker: the learner's lines ("You") show
// their first name; every other speaker (Reham, Sara, Omar, ...) is shown
// exactly as written in the lesson data.
export function displaySpeaker(who, first) {
  return who === 'You' ? (first || 'friend') : who;
}

// Fill a {name} placeholder in a UI template. Lesson content never goes
// through this — only greetings / feedback templates.
export function withName(template, first) {
  return String(template || '').replaceAll('{name}', first || 'friend');
}
