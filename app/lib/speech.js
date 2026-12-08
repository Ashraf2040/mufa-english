// ONE place to tune Reham's voice. Browser voices: rate 1 = normal speed.
export const VOICE = { rate: 0.78, firstRate: 0.72, pitch: 0.95 };
const PREFER_FEMALE = /samantha|karen|moira|tessa|serena|zira|aria|jenny|google (us|uk) english female|female/i;
let spokeOnce = false;
let cachedVoices = [];
let voicesTried = false;
function pickEnglishVoice() {
  const vs = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
  const en = vs.filter((v) => /^en[-_]/i.test(v.lang || ''));
  return en.find((v) => PREFER_FEMALE.test(v.name || '') && /en[-_](US|GB)/i.test(v.lang)) || en.find((v) => /en[-_]US/i.test(v.lang)) || en.find((v) => /en[-_]GB/i.test(v.lang)) || en[0] || null;
}
function ttsError(msg) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mufa-tts-error', { detail: msg }));
}
function miaSpeakingEvent(speaking, text, charIndex) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mufa-mia-speaking', { detail: { speaking, text: text || '', charIndex } }));
}
let unlocked = false;
export function isMuted() { try { return typeof window !== 'undefined' && localStorage.getItem('mufa-muted') === '1'; } catch (e) { return false; } }
export function setMuted(m) { try { localStorage.setItem('mufa-muted', m ? '1' : '0'); } catch (e) {} if (m) stopSpeak(); }
// iOS Safari only allows speech after a user gesture: call this from any tap.
export function unlockSpeech() {
  if (unlocked || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  unlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) {}
}
// Reham's chat replies: spoken unless muted (also drives the speaking animation).
export function sayReham(text) { if (isMuted()) return false; return speak(text); }
export function speak(text, onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    ttsError('Audio is not supported in this browser, so I cannot read aloud.');
    if (onEnd) setTimeout(onEnd, 0);
    return false;
  }
  const doSpeak = () => {
    const voice = pickEnglishVoice();
    if (!voice) {
      ttsError('No English voice was found on this device, so audio cannot play. Try another browser (Chrome works best) or check your device language settings.');
      miaSpeakingEvent(false);
      if (onEnd) setTimeout(onEnd, 0);
      return false;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang || 'en-US';
    u.rate = spokeOnce ? VOICE.rate : VOICE.firstRate;
    u.pitch = VOICE.pitch;
    spokeOnce = true;
    u.onend = () => { miaSpeakingEvent(false); if (onEnd) onEnd(); };
    u.onerror = () => { miaSpeakingEvent(false); if (onEnd) onEnd(); };
    u.onboundary = (e) => { if (typeof e.charIndex === 'number') miaSpeakingEvent(true, text, e.charIndex); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    miaSpeakingEvent(true, text);
    return true;
  };
  const haveVoices = window.speechSynthesis.getVoices().length > 0;
  if (!haveVoices && !voicesTried) {
    voicesTried = true;
    let done = false;
    const handler = () => { done = true; cachedVoices = window.speechSynthesis.getVoices(); window.speechSynthesis.removeEventListener('voiceschanged', handler); doSpeak(); };
    window.speechSynthesis.addEventListener('voiceschanged', handler);
    setTimeout(() => { if (!done) { window.speechSynthesis.removeEventListener('voiceschanged', handler); cachedVoices = window.speechSynthesis.getVoices(); doSpeak(); } }, 1500);
    return true;
  }
  cachedVoices = window.speechSynthesis.getVoices();
  return doSpeak();
}
export function stopSpeak() { if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); miaSpeakingEvent(false); }
export function getRecognizer() {
  if (typeof window === 'undefined') return null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = 'en-US';
  r.interimResults = false;
  r.maxAlternatives = 1;
  return r;
}
// Hands-free interview: is continuous speech recognition available?
// Chrome on Android/desktop: yes. iPhone Safari: usually no — the
// interview then falls back to typing / manual mode.
export function srSupported() {
  if (typeof window === 'undefined') return false;
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
