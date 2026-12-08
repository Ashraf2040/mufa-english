'use client';
// Face-to-face live call with Reham: a video-call layout — Reham fills
// the stage (her real rigged 3D avatar, lip-synced to her voice, with
// speaking/listening expressions and natural idle motion), and the
// learner's own camera appears as a self-view tile. The camera stream
// stays ON THE DEVICE: it is never recorded, uploaded, or sent
// anywhere — getUserMedia feeds only this local <video> element.
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import RehamGLB from './RehamGLB';

function FaceStage({ expr }) {
  return (
    <>
      <ambientLight intensity={0.75} color="#fff1de" />
      <directionalLight position={[2.5, 4, 3.5]} intensity={1.05} color="#ffffff" castShadow />
      <directionalLight position={[-3, 2.5, -2]} intensity={0.35} color="#d7ecff" />
      {/* soft room backdrop so she does not float on flat colour */}
      <mesh position={[0, 1.6, -1.2]}>
        <planeGeometry args={[8, 4.5]} />
        <meshStandardMaterial color="#fdf8f0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#e7d9c4" />
      </mesh>
      {/* bust framing: origin at her feet; the camera sits at head
          height and looks at her face (y≈1.55 of the ~1.7-unit figure),
          so her face and upper body fill the frame like a video call. */}
      <group position={[0, 0, 0]}>
        <RehamGLB expression={expr} />
      </group>
      <Html position={[0, 2.05, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
        <div className="room-tag mia"><img src="/avatars/brand128.png" alt="" className="tag-avatar" />Reham — your coach</div>
      </Html>
    </>
  );
}

export default function FaceCall({ speaking, lite = false }) {
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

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
      <div className="facecall-stage" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#0f172a' }}>
        {lite ? (
          <div className="tile on" style={{ padding: '28px 12px', textAlign: 'center' }}>
            <span className={`dot ${speaking ? 'live' : ''}`} />
            <img src="/avatars/brand128.png" alt="Reham, your English coach" className={`tag-avatar${speaking ? ' speaking' : ''}`} style={{ width: 84, height: 84, borderRadius: '50%' }} />
            <div style={{ fontWeight: 800, marginTop: 6 }}>Reham — host{speaking ? ' (speaking…)' : ' (listening…)'}</div>
          </div>
        ) : (
          <div style={{ height: 340 }}>
            <Canvas camera={{ position: [0, 1.52, 1.25], fov: 34 }} dpr={[1, 2]} onCreated={({ camera }) => camera.lookAt(0, 1.48, 0)}>
              <Suspense fallback={null}>
                <FaceStage expr={speaking ? 'explaining' : 'listening'} />
              </Suspense>
            </Canvas>
          </div>
        )}
        {/* self-view tile, bottom right — camera stays on this device */}
        {camOn && (
          <div style={{ position: 'absolute', right: 12, bottom: 12, width: 120, borderRadius: 10, overflow: 'hidden', boxShadow: '0 4px 14px rgba(0,0,0,.35)', background: '#000' }}>
            <video ref={videoRef} muted playsInline autoPlay style={{ width: '100%', display: 'block', transform: 'scaleX(-1)' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, fontSize: 10, color: '#fff', background: 'rgba(0,0,0,.45)', textAlign: 'center', padding: '2px 0' }}>You — on your device only</div>
          </div>
        )}
        <button
          onClick={toggleCam}
          style={{ position: 'absolute', left: 12, bottom: 12 }}
          className="btn ghost btn-sm"
          title="Show or hide your camera. The video stays on your device — nothing is recorded or uploaded."
        >{camOn ? '📷 Hide my camera' : '📹 Face to face (my camera)'}</button>
      </div>
      {camErr && <div className="notice" style={{ marginTop: 8 }}>{camErr}</div>}
      <p className="small" style={{ marginTop: 6 }}>Face to face: Reham talks with you like a video call. Your camera picture never leaves your phone — it is not recorded or uploaded.</p>
    </div>
  );
}
