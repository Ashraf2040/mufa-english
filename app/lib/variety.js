'use client';
// The learner's English variety: British or American. Picked with two icons
// at first entry, changeable any time from the menu. Recorded audio ships in
// the per-variety folders below; the device voice follows the same choice
// when it has a matching English voice.
const KEY = 'mufa-variety';
export const VARIETIES = [
  { id: 'british', label: 'British English', icon: '🇬🇧', lang: 'en-GB' },
  { id: 'american', label: 'American English', icon: '🇺🇸', lang: 'en-US' },
];
export function getVariety() {
  try { const v = window.localStorage.getItem(KEY); return VARIETIES.some((x) => x.id === v) ? v : null; } catch (e) { return null; }
}
export function varietyOrDefault() { return getVariety() || 'british'; }
export function varietyLang() { return (VARIETIES.find((x) => x.id === varietyOrDefault()) || VARIETIES[0]).lang; }
export function setVariety(v) {
  if (!VARIETIES.some((x) => x.id === v)) return;
  try { window.localStorage.setItem(KEY, v); } catch (e) {}
  try { window.dispatchEvent(new Event('mufa-variety')); } catch (e) {}
}
// Recorded-audio folders per variety. There is deliberately NO cross-accent
// fallback: when a recording is missing in the chosen variety, the player
// says so instead of speaking the wrong accent.
const AUDIO_DIRS = {
  'dialogue-audio': { british: '/dialogue-audio', american: '/us-dialogue-audio' },
  'reading-audio': { british: '/gb-reading-audio', american: '/us-reading-audio' },
  'coach-audio': { british: '/gb-coach-audio', american: '/us-coach-audio' },
  'phonics-audio': { british: '/phonics-audio', american: '/us-phonics-audio' },
  'voice': { british: '/gb-voice', american: '/voice' },
};
export function audioUrl(set, file) {
  const d = AUDIO_DIRS[set];
  return `${(d && d[varietyOrDefault()]) || `/${set}`}/${file}`;
}
