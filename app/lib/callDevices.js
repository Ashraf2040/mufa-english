// Shared device check. Keep valid audio or video when the other is unavailable.
const MIC = { echoCancellation: true, noiseSuppression: true };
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

export async function checkCallDevices({ audio, video, isCurrent }) {
  const issues = { audio: '', video: '' };
  const got = [];
  const acquire = async (wantMic, wantCamera) => {
    if (!isCurrent()) return false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: wantMic ? MIC : false, video: wantCamera ? CAMERA : false });
    if (!isCurrent()) { stopCapture(stream); return false; }
    got.push(...stream.getTracks());
    return true;
  };
  if (audio || video) {
    if (!navigator.mediaDevices?.getUserMedia) {
      if (audio) issues.audio = 'Not available in this browser.';
      if (video) issues.video = 'Not available in this browser.';
    } else {
      if (audio && video) {
        try { await acquire(true, true); } catch { /* Check each separately below. */ }
      }
      for (const [kind, wanted] of [['audio', audio], ['video', video]]) {
        if (!wanted || !isCurrent() || got.some((t) => t.kind === kind && t.readyState === 'live')) continue;
        try {
          if (await acquire(kind === 'audio', kind === 'video') && !got.some((t) => t.kind === kind && t.readyState === 'live')) {
            issues[kind] = 'No live track from this device. Try again.';
          }
        } catch (e) { issues[kind] = captureIssue(e); }
      }
    }
  }
  if (!isCurrent()) { got.forEach((t) => t.stop()); return null; }
  return { stream: got.length ? new MediaStream(got) : null, issues };
}

export function watchCallDevices(stream, update) {
  const tracks = stream?.getTracks() || [];
  for (const t of tracks) for (const event of ['ended', 'mute', 'unmute']) t.addEventListener(event, update);
  return () => { for (const t of tracks) for (const event of ['ended', 'mute', 'unmute']) t.removeEventListener(event, update); };
}
