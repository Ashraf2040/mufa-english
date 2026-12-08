// Design tokens — teal is the only primary colour. Red is reserved for
// destructive actions only (End Call, Delete, Remove). See globals.css.
export const TOKENS = {
  colors: {
    teal: '#0f766e', tealDark: '#0b5e57', tealLight: '#ccfbf1',
    ink: '#134e4a', muted: '#64748b', bg: '#f0fdfa', card: '#ffffff',
    line: '#e2e8f0', gold: '#f59e0b',
    danger: '#b91c1c', dangerDark: '#991b1b',
    success: '#15803d', successBg: '#f0fdf4',
  },
  radius: { card: 18, button: 999, input: 12 },
  spacing: { card: 16, gap: 12 },
  type: { h1: 22, h2: 18, h3: 16, body: 15, small: 12.5 },
  tapTarget: 44,
};
export const BADGES = [
  { id: 'first-lesson', name: 'First Lesson', desc: 'Finished your first lesson.', icon: '🌱' },
  { id: 'streak-7', name: '7-Day Streak', desc: 'Practised 7 days in a row.', icon: '🔥' },
  { id: 'brave-speaker', name: 'Brave Speaker', desc: 'Answered by voice 5 times.', icon: '🎤' },
  { id: 'group-helper', name: 'Group Helper', desc: 'Posted 10 messages in a group.', icon: '🤝' },
  { id: 'perfect-score', name: 'Perfect Score', desc: 'Scored 100 on a lesson.', icon: '⭐' },
];
// Badge state is derived from real progress only — nothing is awarded
// for opening a page. Voice answers are counted from history entries
// with detail.via === 'voice'; group messages from group message counts.
export function earnedBadges(progress, groupMsgCount = 0) {
  const h = progress?.history || [];
  const lessonsDone = Object.keys(progress?.lessons || {}).length;
  const voiceCount = h.filter((x) => x.detail?.via === 'voice').length;
  const perfect = Object.values(progress?.lessons || {}).some((s) => s === 100);
  const out = [];
  if (lessonsDone >= 1) out.push('first-lesson');
  if ((progress?.streak || 0) >= 7) out.push('streak-7');
  if (voiceCount >= 5) out.push('brave-speaker');
  if (groupMsgCount >= 10) out.push('group-helper');
  if (perfect) out.push('perfect-score');
  return out;
}
export function weeklyGoal(progress) {
  // Goal: 3 lessons this week (Mon–Sun). Gentle, never guilt text.
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now); monday.setDate(now.getDate() - day); monday.setHours(0, 0, 0, 0);
  const done = (progress?.history || []).filter((x) => x.type === 'lesson' && new Date(x.at) >= monday).length;
  return { target: 3, done: Math.min(done, 3), remaining: Math.max(0, 3 - done) };
}
