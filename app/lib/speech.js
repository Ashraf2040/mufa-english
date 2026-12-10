// ONE place to tune Reham's voice. Browser voices: rate 1 = normal speed.
export const VOICE = { rate: 0.78, firstRate: 0.72, pitch: 0.95 };
const PREFER_FEMALE = /samantha|karen|moira|tessa|serena|zira|aria|jenny|google (us|uk) english female|female/i;
// Real lip-sync video clips of Reham (public/clips) for the FIXED lines
// (welcome, closing, first teaching questions, call greeting). One shared
// <video>; the room/call components mount it into her avatar while a clip
// plays. Any problem falls back to the recording, then the browser voice.
let clipMan = null, clipTried = false, vid = null;
export function getClipVideo() {
  if (typeof document === 'undefined') return null;
  if (!vid) {
    vid = document.createElement('video');
    vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.setAttribute('webkit-playsinline', '');
    vid.preload = 'auto'; vid.disableRemotePlayback = true; vid.controls = false; vid.setAttribute('disableRemotePlayback', ''); vid.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback');
    vid.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;background:#000';
  }
  return vid;
}
function loadClips() {
  if (clipTried || typeof window === 'undefined') return;
  clipTried = true;
  fetch('/clips/manifest.json').then((r) => (r.ok ? r.json() : [])).then((m) => {
    clipMan = { exact: new Map(), pats: [] };
    m.forEach((e) => { if (e.k) clipMan.exact.set(e.k, e.f); else clipMan.pats.push([new RegExp(e.re), e.f]); });
  }).catch(() => { clipMan = null; });
}
function clipFor(text) {
  if (!clipMan) return null;
  const k = String(text).trim().toLowerCase().replace(/\s+/g, ' ');
  if (clipMan.exact.has(k)) return clipMan.exact.get(k);
  const t = String(text).trim().replace(/\s+/g, ' ');
  for (const [re, f] of clipMan.pats) if (re.test(t)) return f;
  return null;
}
function stopClip() { if (vid) { vid.onended = null; vid.onerror = null; try { vid.pause(); } catch (e) {} } }
function playClip(file, text, onEnd) {
  try {
    const v = getClipVideo();
    if (!v) return false;
    v.muted = false; v.volume = 1;
    v.onended = () => { miaSpeakingEvent(false); if (onEnd) onEnd(); };
    v.onerror = () => { miaSpeakingEvent(false); playRec(text, onEnd); };
    v.src = '/clips/' + file;
    miaSpeakingEvent(true, text, 0, true);
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => { stopClip(); miaSpeakingEvent(false); playRec(text, onEnd); });
    return true;
  } catch (e) { return false; }
}
function playRec(text, onEnd) {
  const f = recFor(text);
  if (f && playRecording(f, text, onEnd)) return true;
  return speakSynth(text, onEnd);
}
let spokeOnce = false;
// Natural neural-voice recordings (public/voice, Aria, made once offline)
// for the FIXED interview lines. Anything else (or any failure) falls
// back to the browser voice below. One shared <audio> element, unlocked
// on the first tap, so iPhone Safari allows later automatic playback.
let manifest = null, manifestTried = false, rec = null;
function loadManifest() {
  if (manifestTried || typeof window === 'undefined') return;
  manifestTried = true;
  fetch('/voice/manifest.json').then((r) => (r.ok ? r.json() : [])).then((m) => {
    manifest = { exact: new Map(), pats: [] };
    m.forEach((e) => { if (e.k) manifest.exact.set(e.k, e.f); else manifest.pats.push([new RegExp(e.re), e.f]); });
  }).catch(() => { manifest = null; });
}
if (typeof window !== 'undefined') setTimeout(() => { loadManifest(); loadClips(); }, 0);
function recFor(text) {
  if (!manifest) return null;
  const k = String(text).trim().toLowerCase().replace(/\s+/g, ' ');
  if (manifest.exact.has(k)) return manifest.exact.get(k);
  const t = String(text).trim().replace(/\s+/g, ' ');
  for (const [re, f] of manifest.pats) if (re.test(t)) return f;
  return null;
}
function playRecording(file, text, onEnd) {
  try {
    if (!rec) rec = new Audio();
    rec.onended = () => { miaSpeakingEvent(false); if (onEnd) onEnd(); };
    rec.onerror = () => { miaSpeakingEvent(false); speakSynth(text, onEnd); };
    rec.src = '/voice/' + file;
    const pr = rec.play();
    miaSpeakingEvent(true, text);
    if (pr && pr.catch) pr.catch(() => { miaSpeakingEvent(false); speakSynth(text, onEnd); });
    return true;
  } catch (e) { return false; }
}
let cachedVoices = [];
let voicesTried = false;
// ---------- Dialogue Player: two-voice line-by-line playback ----------
// Speakers in a dialogue get different voices so a conversation sounds
// like two people talking, not one voice reading everything. Browser
// speechSynthesis only — zero cost, nothing uploaded.
const PREFER_MALE = /daniel|david|james|alex|fred|google (us|uk) english male|\bmale\b/i;
const isEnVoice = (v) => /^en[-_]/i.test(v.lang || '');
// English voices on this device. Waits briefly for voiceschanged
// (voices load async, especially on first visit).
export function listEnglishVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([]);
  const have = window.speechSynthesis.getVoices().filter(isEnVoice);
  if (have.length) { cachedVoices = window.speechSynthesis.getVoices(); return Promise.resolve(have); }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; cachedVoices = window.speechSynthesis.getVoices(); resolve(cachedVoices.filter(isEnVoice)); };
    const h = () => { window.speechSynthesis.removeEventListener('voiceschanged', h); finish(); };
    window.speechSynthesis.addEventListener('voiceschanged', h);
    setTimeout(() => { window.speechSynthesis.removeEventListener('voiceschanged', h); finish(); }, 1500);
  });
}
// Reham's voice, picked from an already-loaded list (same preference as speak()).
export function pickRehamVoice(vs) {
  const en = (vs || []).filter(isEnVoice);
  return en.find((v) => PREFER_FEMALE.test(v.name || '') && /en[-_](US|GB)/i.test(v.lang)) || en.find((v) => /en[-_]US/i.test(v.lang)) || en.find((v) => /en[-_]GB/i.test(v.lang)) || en[0] || null;
}
// A second, different English voice for the other speaker — a male voice
// when the device has one, otherwise any other English voice. Null when
// the device has only one English voice (caller falls back to pitch).
export function pickSecondVoice(vs, first) {
  const en = (vs || []).filter(isEnVoice).filter((v) => v !== first && v.name !== (first && first.name));
  return en.find((v) => PREFER_MALE.test(v.name || '') && /en[-_]US/i.test(v.lang))
    || en.find((v) => PREFER_MALE.test(v.name || '') && /en[-_]GB/i.test(v.lang))
    || en.find((v) => PREFER_MALE.test(v.name || ''))
    || en[0] || null;
}
// Speak one line with an explicit voice. Resolves on end, error, or a
// safety timeout (some browsers never fire onend after a cancel). It
// never cancels anything itself — the caller sequences and stops playback.
export function speakLine(text, { voice, rate, pitch } = {}) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) { resolve(false); return; }
    let done = false;
    const finish = (ok) => { if (done) return; done = true; resolve(ok); };
    try {
      const u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang || 'en-US'; } else u.lang = 'en-US';
      u.rate = rate || VOICE.rate;
      u.pitch = pitch == null ? VOICE.pitch : pitch;
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      window.speechSynthesis.speak(u);
      // Safety net: ~580ms/word at Reham's rate, min 4s, max 60s.
      const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
      const ms = Math.min(60000, Math.max(4000, (words * 450) / (rate || 1)));
      setTimeout(() => finish(false), ms);
    } catch (e) { finish(false); }
  });
}
function pickEnglishVoice() {
  const vs = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
  return pickRehamVoice(vs);
}
function ttsError(msg) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mufa-tts-error', { detail: msg }));
}
function miaSpeakingEvent(speaking, text, charIndex, clip) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('mufa-mia-speaking', { detail: { speaking, text: text || '', charIndex, clip: !!clip } }));
}
let unlocked = false;
export function isMuted() { try { return typeof window !== 'undefined' && localStorage.getItem('mufa-muted') === '1'; } catch (e) { return false; } }
export function setMuted(m) { try { localStorage.setItem('mufa-muted', m ? '1' : '0'); } catch (e) {} if (m) stopSpeak(); }
// iOS Safari only allows speech after a user gesture: call this from any tap.
export function unlockSpeech() {
  if (unlocked || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  unlocked = true;
  loadManifest(); loadClips();
  try { const v = getClipVideo(); if (v) { v.muted = true; v.src = 'data:video/mp4;base64,'; v.play().catch(() => {}); v.pause(); v.muted = false; } } catch (e) {}
  try { if (!rec) rec = new Audio(); rec.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; rec.play().catch(() => {}); } catch (e) {}
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) {}
}
// Reham's chat replies: spoken unless muted (also drives the speaking animation).
export function sayReham(text) { if (isMuted()) return false; return speak(text); }
export function speak(text, onEnd) {
  loadManifest(); loadClips();
  stopClip();
  if (typeof window !== 'undefined') { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} if (rec) { rec.onended = null; rec.onerror = null; try { rec.pause(); } catch (e) {} } }
  const cf = clipFor(text);
  if (cf && playClip(cf, text, onEnd)) return true;
  return playRec(text, onEnd);
}
function speakSynth(text, onEnd) {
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
export function stopSpeak() { stopClip(); if (rec) { rec.onended = null; rec.onerror = null; try { rec.pause(); } catch (e) {} } if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); miaSpeakingEvent(false); }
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
