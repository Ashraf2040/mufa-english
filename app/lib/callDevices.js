// Shared device check. Keep valid audio or video when the other is unavailable.
const MIC = { echoCancellation: true, noiseSuppression: true };
const DEVICE_CHECK_TIMEOUT_MS = 12_000;
const TIMEOUT_MESSAGE = 'Device permission is still pending. Allow it in the browser, or continue with this device off.';
const CAMERA = { width: { ideal: 480 }, height: { ideal: 360 } };

export function pickLiveTrack(stream, kind) {
  return stream?.getTracks().find((t) => t.kind === kind && t.readyState === 'live');
}

export function stopCapture(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}

export function captureIssue(error) {
  switch (error?.name) {
    case 'NotAllowedError': case 'PermissionDeniedError': case 'SecurityError': return 'Permission blocked. Allow access in your browser or device settings, then try again.';
    case 'NotFoundError': case 'DevicesNotFoundError': return 'No device found. Check that it is connected, then try again.';
    case 'NotReadableError': case 'TrackStartError': case 'AbortError': return 'Could not start. Close other apps using it, then try again.';
    default: return 'Could not open this device. Check your browser or device settings, then try again.';
  }
}

export async function checkCallDevices({ audio, video, isCurrent, timeoutMs = DEVICE_CHECK_TIMEOUT_MS }) {
  const issues = { audio: '', video: '' };
  const got = [];
  let expired = false;
  let timer;
  const stillChecking = () => isCurrent() && !expired;
  const acquire = async (wantMic, wantCamera) => {
    if (!stillChecking()) return false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: wantMic ? MIC : false, video: wantCamera ? CAMERA : false });
    if (!stillChecking()) { stopCapture(stream); return false; }
    got.push(...stream.getTracks());
    return true;
  };
  const check = async () => {
    if (!audio && !video) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      if (audio) issues.audio = 'Not available in this browser.';
      if (video) issues.video = 'Not available in this browser.';
      return;
    }
    if (audio && video) {
      try { await acquire(true, true); } catch { /* Check each separately below. */ }
    }
    for (const [kind, wanted] of [['audio', audio], ['video', video]]) {
      if (!wanted || !stillChecking() || got.some((t) => t.kind === kind && t.readyState === 'live')) continue;
      try {
        if (await acquire(kind === 'audio', kind === 'video') && !got.some((t) => t.kind === kind && t.readyState === 'live')) {
          issues[kind] = 'No live track from this device. Try again.';
        }
      } catch (e) { if (stillChecking()) issues[kind] = captureIssue(e); }
    }
  };
  // A permission prompt can stay unanswered indefinitely. Stop waiting,
  // keep any tracks already acquired, and stop any stream that arrives late.
  try {
    await Promise.race([check(), new Promise((resolve) => {
      timer = setTimeout(() => { expired = true; resolve(); }, timeoutMs);
    })]);
  } finally {
    clearTimeout(timer);
  }
  if (!isCurrent()) { got.forEach((t) => t.stop()); return null; }
  if (expired) {
    if (audio && !issues.audio && !got.some((t) => t.kind === 'audio' && t.readyState === 'live')) issues.audio = TIMEOUT_MESSAGE;
    if (video && !issues.video && !got.some((t) => t.kind === 'video' && t.readyState === 'live')) issues.video = TIMEOUT_MESSAGE;
  }
  return { stream: got.length ? new MediaStream(got) : null, issues };
}

export function watchCallDevices(stream, update) {
  const tracks = stream?.getTracks() || [];
  for (const t of tracks) for (const event of ['ended', 'mute', 'unmute']) t.addEventListener(event, update);
  return () => { for (const t of tracks) for (const event of ['ended', 'mute', 'unmute']) t.removeEventListener(event, update); };
}
