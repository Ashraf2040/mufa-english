'use client';
// Face-to-face live call with Reham — her REAL full photo fills the
// call frame like a video-call portrait (whole picture visible, face
// never cut), over a soft blurred backdrop of the same photo that
// fills any letterbox gap. Overlays: name tag, call timer, speaking
// glow + animated sound waves, calm "listening" state, round call
// controls, and the learner's self-view tile. No 3D Reham anywhere —
// the owner chose her real photo. The camera stays ON THE DEVICE: it
// is never recorded, uploaded, or sent anywhere.
import { useEffect, useRef, useState } from 'react';
import useClipVideo from './useClipVideo';

const PHOTO = '/avatars/face512.png';
const PHOTO_FALLBACK = '/avatars/brand512.png';

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function FaceCall({ speaking, listening, lite = false, children }) {
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const videoRef = useRef(null);
  const clip = useClipVideo();
  const streamRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  async function toggleCam() {
    if (camOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCamOn(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = s;
      if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play().catch(() => {}); }
      setCamOn(true);
      setCamErr('');
    } catch (e) {
      setCamErr('Camera is not available — allow camera permission and try again. The call works fine without it.');
    }
  }
  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  return (
    <div>
      <style>{`
        .fc-stage { position: relative; border-radius: 16px; overflow: hidden; background: #1c1917; aspect-ratio: 4 / 4.6; max-height: 520px; }
        .fc-bg { position: absolute; inset: -40px; background-position: center; background-size: cover; filter: blur(46px) saturate(1.15) brightness(1.05); transform: scale(1.15); }
        .fc-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; animation: fc-breathe 4.6s ease-in-out infinite; }
        @keyframes fc-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.018); } }
        .fc-scrim { position: absolute; left: 0; right: 0; bottom: 0; height: 130px; background: linear-gradient(to top, rgba(15,15,14,.72), rgba(15,15,14,0)); pointer-events: none; }
        .fc-glow { position: absolute; inset: 0; pointer-events: none; }
        .fc-glow.speaking { animation: fc-edges 1.15s ease-in-out infinite; }
        @keyframes fc-edges { 0%,100% { box-shadow: inset 0 0 0 3px rgba(45,212,191,.55), inset 0 0 34px rgba(45,212,191,.25); } 50% { box-shadow: inset 0 0 0 4px rgba(45,212,191,.95), inset 0 0 52px rgba(45,212,191,.4); } }
        .fc-waves { position: absolute; left: 0; right: 0; bottom: 64px; display: flex; gap: 5px; align-items: flex-end; justify-content: center; height: 26px; }
        .fc-waves i { width: 5px; border-radius: 3px; background: #5eead4; display: block; }
        .fc-waves.on i { animation: fc-wave 0.9s ease-in-out infinite; }
        .fc-waves i:nth-child(1) { height: 10px; animation-delay: 0s; }
        .fc-waves i:nth-child(2) { height: 20px; animation-delay: .12s; }
        .fc-waves i:nth-child(3) { height: 26px; animation-delay: .24s; }
        .fc-waves i:nth-child(4) { height: 18px; animation-delay: .36s; }
        .fc-waves i:nth-child(5) { height: 11px; animation-delay: .48s; }
        .fc-waves:not(.on) i { height: 5px !important; opacity: .55; animation: none; }
        @keyframes fc-wave { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1.12); } }
        .fc-status { position: absolute; left: 0; right: 0; bottom: 40px; text-align: center; color: #f5f5f4; font-weight: 700; font-size: 14px; text-shadow: 0 1px 4px rgba(0,0,0,.55); }
        .fc-nametag { position: absolute; top: 12px; left: 12px; display: flex; align-items: center; gap: 7px; background: rgba(0,0,0,.42); color: #fff; border-radius: 999px; padding: 5px 12px 5px 6px; font-size: 12px; font-weight: 700; backdrop-filter: blur(4px); }
        .fc-nametag img { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; }
        .fc-timer { position: absolute; top: 12px; right: 12px; background: rgba(0,0,0,.42); color: #fff; border-radius: 999px; padding: 7px 12px; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; backdrop-filter: blur(4px); }
        .fc-timer .rec { color: #4ade80; margin-right: 5px; }
        .fc-selfview { position: absolute; right: 12px; bottom: 74px; width: 108px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,.4); background: #000; border: 2px solid rgba(255,255,255,.75); }
        .fc-selfview video { width: 100%; display: block; transform: scaleX(-1); }
        .fc-selfview .lbl { position: absolute; left: 0; right: 0; bottom: 0; font-size: 10px; color: #fff; background: rgba(0,0,0,.5); text-align: center; padding: 2px 0; }
        .fc-controls { position: absolute; left: 0; right: 0; bottom: 12px; display: flex; justify-content: center; gap: 10px; pointer-events: none; }
        .fc-controls > * { pointer-events: auto; }
        .fc-ctrl { width: 46px; height: 46px; border-radius: 50%; border: none; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 10px rgba(0,0,0,.35); background: rgba(255,255,255,.92); }
        .fc-ctrl.off { background: rgba(60,60,60,.85); color: #fff; }
      `}</style>
      <div className="fc-stage">
        <div className="fc-bg" style={{ backgroundImage: `url(${PHOTO}), url(${PHOTO_FALLBACK})` }} />
        <img
          className="fc-photo"
          src={PHOTO}
          onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = PHOTO_FALLBACK; } }}
          alt="Reham, your English coach"
        />
        <div ref={clip.box} style={{ position: 'absolute', inset: 0, display: clip.on ? 'block' : 'none', background: '#000' }} />
        <div className="fc-scrim" />
        <div className={`fc-glow ${speaking ? 'speaking' : ''}`} />
        <div className="fc-nametag"><img src="/avatars/brand128.png" alt="" />Reham — your coach</div>
        <div className="fc-timer"><span className="rec">●</span>{fmt(elapsed)}</div>
        <div className={`fc-waves ${speaking ? 'on' : ''}`} aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="fc-status">{speaking ? 'Reham is speaking…' : listening ? 'Your turn: listening now.' : 'Tap SPEAK when you are ready.'}</div>
        {camOn && (
          <div className="fc-selfview">
            <video ref={videoRef} muted playsInline autoPlay />
            <div className="lbl">You — on your device only</div>
          </div>
        )}
        <div className="fc-controls">
          <button className={`fc-ctrl ${camOn ? '' : 'off'}`} onClick={toggleCam} title="Show or hide your camera. The video stays on your device — nothing is recorded or uploaded.">{camOn ? '📹' : '📷'}</button>
        </div>
      </div>
      {camErr && <div className="notice" style={{ marginTop: 8 }}>{camErr}</div>}
      <p className="small" style={{ marginTop: 6 }}>Face to face: Reham talks with you like a warm video call. Your camera picture never leaves your phone — it is not recorded or uploaded.</p>
      {children}
    </div>
  );
}
