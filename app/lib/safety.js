// Kids-safety text filter — free, local, no external service.
// Replaces personal info and rude words with *** and tells the caller
// a kind warning was needed. Used for group chat, call-room chat and
// display names (server-side, so a client cannot bypass it).
const BAD = [
  'fuck','shit','bitch','asshole','bastard','damn','crap','dick','pussy','porn',
  'sex','sexy','penis','vagina','whore','slut','wank','cock','piss','bollocks',
  'bloody hell','kill yourself','hate you',
];
export function cleanText(input) {
  let t = String(input || '');
  let flagged = false;
  const replace = (re) => { if (re.test(t)) { flagged = true; t = t.replace(re, '***'); } };
  replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g);           // email
  replace(/https?:\/\/\S+/gi);                         // links
  replace(/www\.\S+/gi);                              // bare links
  replace(/(\+?\d[\s\-()]?){7,}\d/g);                  // phone numbers
  replace(/\b\d{5,}\b/g);                             // long digit strings (addresses/codes)
  for (const w of BAD) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    if (re.test(t)) { flagged = true; t = t.replace(re, '***'); }
  }
  return { text: t.slice(0, 500), flagged };
}
export function cleanName(input) {
  const { text, flagged } = cleanText(String(input || '').trim().slice(0, 40));
  return { name: text.replace(/\s+/g, ' ') || 'Learner', flagged };
}
// Room invite codes: 6 chars, no 0/O/1/I (never confused when read aloud).
export function newRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
export function isValidRoomCode(code) {
  return /^[A-HJ-NP-Z2-9]{6}$/.test(String(code || '').toUpperCase());
}
