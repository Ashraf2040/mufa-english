// Call recording (host only): composites the stage + participant videos
// onto a canvas and mixes the audio tracks, then records with
// MediaRecorder and downloads a .webm file to the device that started
// it. NOTHING is uploaded or stored server-side.
//
// Honest limits: recording needs MediaRecorder + canvas.captureStream.
// iOS Safari does not reliably support this combination, so on such a
// browser the Record button explains that instead of failing silently.
// The room hook broadcasts the recording state, so EVERYONE in the room
// sees the "Recording" indicator — there is no hidden recording.
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  for (const m of candidates) {
    try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {}
  }
  return '';
}

export function recordingSupported() {
  if (typeof window === 'undefined') return { ok: false, note: 'Recording is not available.' };
  if (typeof MediaRecorder === 'undefined') return { ok: false, note: 'Recording is not available in this browser — try desktop Chrome. On iPhone Safari, recording is not supported.' };
  try {
    const c = document.createElement('canvas');
    if (typeof c.captureStream !== 'function') return { ok: false, note: 'Recording is not available in this browser — it needs canvas recording support. Try desktop Chrome. On iPhone Safari, recording is not supported.' };
  } catch (e) {
    return { ok: false, note: 'Recording is not available in this browser — try desktop Chrome.' };
  }
  return { ok: true, note: '' };
}

export function useCallRecorder({ local, remotes, screenRemotes, myScreen, stage, stageCanvasRef, roomCode, onStateChange }) {
  const [recording, setRecording] = useState(false);
  const [recError, setRecError] = useState('');
  const stateRef = useRef({ local, remotes, screenRemotes, myScreen, stage });
  stateRef.current = { local, remotes, screenRemotes, myScreen, stage };
  const recRef = useRef(null); // {recorder, canvas, raf, ctx, audioCtx, chunks, videos: Map}

  const ensureVideo = useCallback((map, key, stream) => {
    let entry = map.get(key);
    if (entry && entry.stream === stream) return entry.el;
    if (entry) { try { entry.el.pause(); entry.el.srcObject = null; } catch (e) {} }
    const el = document.createElement('video');
    el.muted = true;
    el.playsInline = true;
    el.srcObject = stream;
    el.play().catch(() => {});
    map.set(key, { el, stream });
    return el;
  }, []);

  const drawFrame = useCallback((canvas, ctx, videos) => {
    const S = stateRef.current;
    const W = canvas.width; const H = canvas.height;
    ctx.fillStyle = '#0b1f1e';
    ctx.fillRect(0, 0, W, H);
    const drawVideo = (el, x, y, w, h) => {
      try {
        if (el && el.videoWidth > 0 && el.readyState >= 2) {
          const vw = el.videoWidth; const vh = el.videoHeight;
          const scale = Math.max(w / vw, h / vh);
          const dw = vw * scale; const dh = vh * scale;
          ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
          return true;
        }
      } catch (e) {}
      return false;
    };
    const drawCanvasEl = (el, x, y, w, h) => {
      try {
        if (el && el.width > 0) {
          const scale = Math.min(w / el.width, h / el.height);
          const dw = el.width * scale; const dh = el.height * scale;
          ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
          return true;
        }
      } catch (e) {}
      return false;
    };
    const stageEl = stageCanvasRef?.current;
    const st = S.stage;
    let drewStage = false;
    if (st?.kind === 'screen') {
      const stream = st.by === 'me' ? S.myScreen : (S.screenRemotes.find((r) => r.id === st.by)?.stream || null);
      if (stream) drewStage = drawVideo(ensureVideo(videos, `screen-${st.by}`, stream), 0, 0, W, H);
    } else if ((st?.kind === 'material' || st?.kind === 'whiteboard') && stageEl) {
      drewStage = drawCanvasEl(stageEl, 0, 0, W, H);
    }
    if (!drewStage) {
      // No stage (or stage not ready): equal grid of videos.
      const tiles = [];
      if (S.local) tiles.push({ key: 'me', stream: S.local, label: 'You' });
      for (const r of S.remotes) if (r.stream) tiles.push({ key: r.id, stream: r.stream, label: r.name });
      const n = tiles.length || 1;
      const cols = n <= 1 ? 1 : 2;
      const rows = Math.ceil(n / cols);
      const cw = W / cols; const ch = H / rows;
      tiles.forEach((t, i) => {
        const el = ensureVideo(videos, t.key, t.stream);
        if (!drawVideo(el, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch)) {
          ctx.fillStyle = '#134e4a';
          ctx.fillRect((i % cols) * cw + 4, Math.floor(i / cols) * ch + 4, cw - 8, ch - 8);
        }
      });
    } else if (S.local) {
      // Stage mode: small picture-in-picture of me.
      const el = ensureVideo(videos, 'me', S.local);
      drawVideo(el, W - 260, H - 160, 240, 140);
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 3;
      ctx.strokeRect(W - 260, H - 160, 240, 140);
    }
    // Recording dot + label baked into the video itself.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(28, 28, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('REC', 44, 35);
  }, [ensureVideo, stageCanvasRef]);

  const start = useCallback(() => {
    const support = recordingSupported();
    if (!support.ok) { setRecError(support.note); return false; }
    if (recRef.current) return true;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1280; canvas.height = 720;
      const ctx = canvas.getContext('2d');
      const videos = new Map();
      const stream = canvas.captureStream(30);
      // Mix audio: every participant's audio + my mic (+ screen audio).
      const AC = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AC();
      const dest = audioCtx.createMediaStreamDestination();
      const S = stateRef.current;
      const allStreams = [S.local, ...S.remotes.map((r) => r.stream), S.myScreen, ...S.screenRemotes.map((r) => r.stream)].filter(Boolean);
      for (const s of allStreams) {
        try {
          if ((s.getAudioTracks?.() || []).length) {
            const src = audioCtx.createMediaStreamSource(s);
            src.connect(dest);
          }
        } catch (e) {}
      }
      for (const t of dest.stream.getAudioTracks()) stream.addTrack(t);
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 2500000 } : undefined);
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        try { audioCtx.close(); } catch (e) {}
        videos.forEach((v) => { try { v.el.pause(); v.el.srcObject = null; } catch (e) {} });
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
          a.href = url;
          a.download = `mufa-call-${roomCode}-${stamp}.webm`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
      };
      recorder.onerror = () => { setRecError('Recording stopped with an error. Try desktop Chrome.'); };
      const loop = () => {
        drawFrame(canvas, ctx, videos);
        recRef.current.raf = requestAnimationFrame(loop);
      };
      recRef.current = { recorder, canvas, videos, chunks, raf: 0, audioCtx };
      recorder.start(1000);
      loop();
      setRecording(true);
      setRecError('');
      onStateChange?.(true);
      return true;
    } catch (e) {
      setRecError('Recording could not start in this browser. Try desktop Chrome — on iPhone Safari, recording is not supported.');
      return false;
    }
  }, [drawFrame, roomCode, onStateChange]);

  const stop = useCallback(() => {
    const cur = recRef.current;
    if (!cur) return;
    recRef.current = null;
    try { cancelAnimationFrame(cur.raf); } catch (e) {}
    try { if (cur.recorder.state !== 'inactive') cur.recorder.stop(); } catch (e) {}
    setRecording(false);
    onStateChange?.(false);
  }, [onStateChange]);

  // Stop recording if the component unmounts mid-recording.
  useEffect(() => () => { try { recRef.current?.recorder?.stop(); } catch (e) {} }, []);

  return { recording, recError, start, stop, supported: recordingSupported() };
}
