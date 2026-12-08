'use client';
// Teacher Interview room in 3D — a bright international-school
// office: wooden desk between Ms. Carter and the candidate, whiteboard
// showing the subject / phase / question number, bookshelf, plant,
// window, soft lighting and subtle shadows, teal/white palette.
//
// Ms. Carter is the REAL rigged GLB model (CarterGLB.js — Microsoft
// Rocketbox, MIT), seated behind the desk opposite the candidate's
// viewpoint. "You" sit on the near side, back to the camera.
//
// The camera drifts slowly (gentle auto-orbit, capped) and leans in
// toward Ms. Carter while she asks a question, and toward the
// candidate's side while the learner answers — all movement damped, so
// the frame is stable and never jumps. On Lite mode, slow devices, or
// no WebGL, the `fallback` node (the 2D InterviewScene) is rendered
// instead. Responsive: the canvas is 100% wide, ~280px tall, so it
// fits a 390px phone with the avatar still BIG in frame.
import { useRef, useState, Suspense, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import TalkingPhoto from './TalkingPhoto';
import * as THREE from 'three';
import { deviceCanDo3D } from './Mia3D';

// Whiteboard: subject, phase and question number drawn onto a canvas
// texture on the board itself, so the text always fits inside the
// board (no floating HTML that can overflow at small widths).
function useBoardTexture(subject, phase, questionNo, totalQuestions) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 448;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 1024, 448);
    g.fillStyle = '#0f766e';
    g.fillRect(0, 0, 1024, 84);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '700 44px sans-serif';
    g.fillText('TEACHER  INTERVIEW', 512, 58);
    g.fillStyle = '#0f766e';
    g.font = '800 64px sans-serif';
    const title = String(subject || 'Teacher Interview');
    g.fillText(title.length > 22 ? title.slice(0, 22) : title, 512, 180, 940);
    g.fillStyle = '#475569';
    g.font = '600 40px sans-serif';
    g.fillText(String(phase || 'About You'), 512, 258);
    g.fillStyle = '#0f766e';
    g.font = '700 44px sans-serif';
    g.fillText(`Question ${questionNo || 1} of ${totalQuestions || 11}`, 512, 340);
    g.strokeStyle = '#99f6e4';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(120, 392); g.lineTo(904, 392); g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [subject, phase, questionNo, totalQuestions]);
}

// Small desk name plate: "MS. CARTER — HR".
function usePlateTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0f766e';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '800 44px sans-serif';
    g.fillText('MS. CARTER', 256, 56);
    g.font = '600 32px sans-serif';
    g.fillText('HR  •  Interviewer', 256, 100);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

// "You" seat: near side of the desk, back to the camera.
function YouSeat({ active }) {
  const ringRef = useRef();
  useFrame((state) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      ringRef.current.scale.set(s, s, s);
    }
  });
  return (
    <group position={[0.95, 0, 1.55]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.28, -0.12]}><boxGeometry args={[0.55, 0.08, 0.5]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.55, -0.34]}><boxGeometry args={[0.55, 0.6, 0.07]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.2, 0.26, 0.55, 16]} /><meshStandardMaterial color="#fb7185" roughness={0.7} /></mesh>
      <mesh position={[0, 1.08, 0]}><sphereGeometry args={[0.21, 20, 16]} /><meshStandardMaterial color="#ffdcb0" roughness={0.6} /></mesh>
      <mesh position={[0, 1.2, -0.04]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.22, 20, 16]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {active && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.9} />
        </mesh>
      )}
      {/* Low by the chair base, so the tag never covers Ms. Carter
          across the desk — the old head-height tag sat right over her.
          No distanceFactor: the tag renders at its small CSS size
          (11.5px / 10px on mobile) instead of being scaled up to fill
          the screen and clipped at 390px. */}
      <Html position={[0, 0.62, 0]} center zIndexRange={[10, 0]}>
        <div className="room-tag you">🎙️ You{active ? ' — your turn' : ''}</div>
      </Html>
    </group>
  );
}

// Damped camera focus: leans toward Ms. Carter while she asks, toward
// the candidate while the learner answers. Damped with a fixed lerp
// factor so the frame glides instead of jumping. The camera distance
// is damped too: it glides in close on Ms. Carter (hero-sized,
// head-and-shoulders fill the frame) and back out while the learner
// answers. The damp is FAST (lambda 3.5) and the camera STARTS close —
// the old slow damp (1.2) from a far start left her a tiny figure for
// seconds, which is what the rejected screenshots caught. Only the
// distance changes, never the orbit direction, so the slow auto-orbit
// keeps working; 2.6 stays above the OrbitControls minDistance of 2.2.
function CameraRig({ focus }) {
  const controls = useThree((s) => s.controls);
  const camera = useThree((s) => s.camera);
  const target = useRef({ x: 0, y: 1.15, z: 0 });
  const off = useRef(new THREE.Vector3());
  useFrame((state, delta) => {
    if (!controls || !camera) return;
    const spots = { carter: [0, 1.45, -1.25], candidate: [0.9, 1.15, 1.45] };
    const spot = spots[focus] || spots.carter;
    target.current.x += (spot[0] - target.current.x) * 0.02;
    target.current.y += (spot[1] - target.current.y) * 0.02;
    target.current.z += (spot[2] - target.current.z) * 0.02;
    controls.target.set(target.current.x, target.current.y, target.current.z);
    const want = focus === 'carter' ? 2.6 : 4.6;
    const dt = Math.min(delta || 0.016, 0.05);
    off.current.subVectors(camera.position, controls.target);
    const len = THREE.MathUtils.damp(off.current.length(), want, 3.5, dt);
    camera.position.copy(controls.target).add(off.current.setLength(len));
  });
  return null;
}

function OfficeScene({ subject, phase, questionNo, totalQuestions, focus, expression }) {
  const boardTexture = useBoardTexture(subject, phase, questionNo, totalQuestions);
  const plateTexture = usePlateTexture();
  const ringRef = useRef();
  useFrame((state) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      ringRef.current.scale.set(s, s, s);
    }
  });
  // Bookshelf books: deterministic colours, three shelves.
  const bookColors = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
  return (
    <>
      {/* Warm three-point light, matching the standalone avatar:
          warm key with soft shadows, cool fill, warm rim, hemisphere
          so skin never goes flat. Plus a soft warm front light aimed
          at Ms. Carter — the old rig lit her mostly from behind, so
          she read as a dark silhouette at distance. */}
      <ambientLight intensity={0.7} />
      <hemisphereLight args={['#ffffff', '#f0e2cf', 0.5]} />
      <directionalLight position={[3, 6, 4]} intensity={1.5} color="#fff2e0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <directionalLight position={[-3, 3, 2]} intensity={0.45} color="#dff3ff" />
      <directionalLight position={[-1, 3, -3]} intensity={0.4} color="#fde68a" />
      <directionalLight position={[0.5, 2.5, 2.5]} intensity={0.7} color="#fff7e6" />
      {/* room shell: wood-tone floor + back wall + side walls + teal wainscot */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#e7d9c4" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2, -3]}>
        <planeGeometry args={[12, 4]} />
        <meshStandardMaterial color="#faf6ef" />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-6, 2, 0]}>
        <planeGeometry args={[9, 4]} />
        <meshStandardMaterial color="#f3ece0" />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[6, 2, 0]}>
        <planeGeometry args={[9, 4]} />
        <meshStandardMaterial color="#f3ece0" />
      </mesh>
      {/* framed school certificates on the back wall */}
      {[[-4.3, 2.6], [-3.4, 2.6]].map(([x, y], i) => (
        <group key={i} position={[x, y, -2.96]}>
          <mesh><boxGeometry args={[0.7, 0.9, 0.04]} /><meshStandardMaterial color="#92400e" roughness={0.6} /></mesh>
          <mesh position={[0, 0, 0.03]}><planeGeometry args={[0.58, 0.78]} /><meshStandardMaterial color="#fffbeb" /></mesh>
          <mesh position={[0, 0.14, 0.04]}><planeGeometry args={[0.4, 0.05]} /><meshStandardMaterial color="#0f766e" /></mesh>
          <mesh position={[0, 0, 0.04]}><planeGeometry args={[0.4, 0.28]} /><meshStandardMaterial color="#e7e5e4" /></mesh>
        </group>
      ))}
      {/* wall clock */}
      <group position={[4.6, 3.2, -2.96]}>
        <mesh><cylinderGeometry args={[0.32, 0.32, 0.05, 24]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0, 0.03]} rotation={[0, 0, -0.6]}><boxGeometry args={[0.03, 0.2, 0.01]} /><meshStandardMaterial color="#0f172a" /></mesh>
        <mesh position={[0.05, -0.02, 0.03]} rotation={[0, 0, -1.9]}><boxGeometry args={[0.025, 0.14, 0.01]} /><meshStandardMaterial color="#0f172a" /></mesh>
      </group>
      {/* ceiling light panel */}
      <mesh position={[0, 3.9, 0]}>
        <boxGeometry args={[1.6, 0.06, 0.7]} />
        <meshBasicMaterial color="#fff7dd" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.55, -2.98]}>
        <boxGeometry args={[12, 0.18, 0.05]} />
        <meshStandardMaterial color="#0f766e" />
      </mesh>
      {/* rug under the desk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.1]}>
        <circleGeometry args={[2.4, 40]} />
        <meshStandardMaterial color="#ccfbf1" roughness={0.9} />
      </mesh>
      {/* whiteboard with subject / phase / question */}
      <mesh position={[-1.6, 2.5, -2.94]}>
        <boxGeometry args={[3.4, 1.55, 0.06]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} />
      </mesh>
      <mesh position={[-1.6, 2.5, -2.9]}>
        <planeGeometry args={[3.2, 1.4]} />
        <meshBasicMaterial map={boardTexture} toneMapped={false} />
      </mesh>
      {/* window (right of the board): sky + frame + sill */}
      <mesh position={[2.6, 2.6, -2.95]}>
        <planeGeometry args={[2.2, 1.8]} />
        <meshBasicMaterial color="#bae6fd" toneMapped={false} />
      </mesh>
      {/* skyline silhouettes in the window */}
      {[[-0.7, -0.35, 0.5], [-0.1, -0.2, 0.8], [0.55, -0.4, 0.4], [0.9, -0.3, 0.65]].map(([dx, dy, h], i) => (
        <mesh key={i} position={[2.6 + dx, 2.6 + dy - (1.8 - h) / 2 + (1.8 - h) / 2, -2.945]}>
          <planeGeometry args={[0.42, h]} />
          <meshBasicMaterial color="#93c5d8" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[2.6, 2.6, -2.93]}>
        <boxGeometry args={[2.3, 0.08, 0.04]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[2.6, 1.75, -2.93]}>
        <boxGeometry args={[2.3, 0.08, 0.04]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[2.6, 2.6, -2.93]}>
        <boxGeometry args={[0.08, 1.8, 0.04]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[2.6, 3.35, -2.93]}>
        <boxGeometry args={[1.1, 0.5, 0.04]} />
        <meshBasicMaterial color="#fde68a" toneMapped={false} />
      </mesh>
      {/* bookshelf (far right): frame + shelves + books */}
      <group position={[3.9, 0, -2.4]}>
        <mesh position={[0, 1.3, 0]}><boxGeometry args={[1.3, 2.6, 0.4]} /><meshStandardMaterial color="#92400e" roughness={0.8} /></mesh>
        {[0.55, 1.25, 1.95].map((y, shelf) => (
          <group key={shelf}>
            <mesh position={[0, y + 0.28, 0.08]}><boxGeometry args={[1.14, 0.05, 0.3]} /><meshStandardMaterial color="#b45309" /></mesh>
            {bookColors.slice(shelf * 3, shelf * 3 + 3).map((c, i) => (
              <mesh key={i} position={[-0.38 + i * 0.36, y + 0.48, 0.08]}>
                <boxGeometry args={[0.28, 0.42, 0.24]} />
                <meshStandardMaterial color={c} roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* plant (far left) */}
      <group position={[-3.9, 0, -2.2]}>
        <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.28, 0.22, 0.5, 16]} /><meshStandardMaterial color="#b45309" roughness={0.8} /></mesh>
        <mesh position={[0, 0.85, 0]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color="#059669" roughness={0.9} /></mesh>
        <mesh position={[0.25, 0.65, 0.1]}><sphereGeometry args={[0.28, 14, 10]} /><meshStandardMaterial color="#10b981" roughness={0.9} /></mesh>
        <mesh position={[-0.25, 0.65, -0.05]}><sphereGeometry args={[0.26, 14, 10]} /><meshStandardMaterial color="#047857" roughness={0.9} /></mesh>
      </group>
      {/* desk: white top, teal edge, wooden legs */}
      <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[3.4, 0.1, 1.4]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[3.44, 0.04, 1.44]} />
        <meshStandardMaterial color="#14b8a6" />
      </mesh>
      {[[-1.55, -0.55], [1.55, -0.55], [-1.55, 0.55], [1.55, 0.55]].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.36, z]}>
          <cylinderGeometry args={[0.05, 0.05, 0.72, 10]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
      ))}
      {/* desk props: papers, notepad + pen, mug, name plate */}
      <mesh position={[-0.55, 0.85, 0.25]} rotation={[0, 0.2, 0]}>
        <boxGeometry args={[0.55, 0.015, 0.4]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      <mesh position={[0.55, 0.85, 0.3]} rotation={[0, -0.15, 0]}>
        <boxGeometry args={[0.4, 0.02, 0.3]} />
        <meshStandardMaterial color="#fef9c3" roughness={0.9} />
      </mesh>
      <mesh position={[0.55, 0.87, 0.3]} rotation={[0, -0.15, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.28, 8]} />
        <meshStandardMaterial color="#0f766e" />
      </mesh>
      <mesh position={[1.25, 0.92, -0.2]}>
        <cylinderGeometry args={[0.09, 0.08, 0.18, 16]} />
        <meshStandardMaterial color="#0f766e" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.88, 0.62]} rotation={[-0.5, 0, 0]}>
        <planeGeometry args={[0.85, 0.21]} />
        <meshBasicMaterial map={plateTexture} toneMapped={false} />
      </mesh>
      {/* Ms. Carter, seated behind the desk facing the candidate.
          BIG in frame: head-and-shoulders fill the upper half. She is
          raised +0.35 so her head, shoulders and upper chest clear the
          desk — at the old height the desk hid everything but her head
          and she read as a tiny figure. */}
      {/* Reham, the interviewer, as her REAL photo (original, untinted)
          on a framed panel behind the desk. Teal glow + sound waves
          while she speaks. No 3D human figure. */}
      <Html position={[0, 1.2, -1.25]} center zIndexRange={[10, 0]}>
        <div style={{ width: 'min(175px, 44vw)', borderRadius: 14, overflow: 'hidden', background: '#fdf8f0', border: '4px solid #ffffff', boxShadow: focus === 'carter' ? '0 0 0 4px rgba(45,212,191,.95), 0 0 30px 6px rgba(45,212,191,.5)' : '0 10px 28px rgba(0,0,0,.3)', position: 'relative' }}>
          <div style={{ aspectRatio: '1 / 1' }}><TalkingPhoto speaking={focus === 'carter'} alt="Reham, HR interviewer" /></div>
          <style>{`@keyframes reham-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.02); } } @keyframes rw { 0%,100% { transform: scaleY(.5); } 50% { transform: scaleY(1.1); } }`}</style>
          <div className="room-tag mia" style={{ position: 'static', transform: 'none', borderRadius: 0, textAlign: 'center', whiteSpace: 'normal' }}>Reham, HR interviewer</div>
          {focus === 'carter' && (
            <div style={{ position: 'absolute', left: 0, right: 0, top: 8, right: 8, left: 'auto', width: 'auto', padding: '4px 6px', borderRadius: 10, background: 'rgba(15,118,110,.8)', display: 'flex', gap: 4, justifyContent: 'center', alignItems: 'flex-end', height: 24 }} aria-hidden="true">
              {[10, 18, 22, 15, 9].map((h, i) => <i key={i} style={{ width: 5, height: h, borderRadius: 3, background: '#5eead4', display: 'block', animation: `rw .9s ease-in-out ${i * 0.12}s infinite` }} />)}
            </div>
          )}
        </div>
      </Html>
      {/* Carter's chair (behind her, mostly hidden by the desk) */}
      <mesh position={[0, 0.28, -1.62]}><boxGeometry args={[0.55, 0.08, 0.5]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.55, -1.84]}><boxGeometry args={[0.55, 0.6, 0.07]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {focus === 'carter' && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -1.25]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.9} />
        </mesh>
      )}
      {/* You, on the near side */}
      <YouSeat active={focus === 'candidate'} />
      <OrbitControls
        makeDefault
        autoRotate
        autoRotateSpeed={0.3}
        enablePan={false}
        minDistance={2.2}
        maxDistance={5.5}
        maxPolarAngle={1.45}
        target={[0, 1.15, 0]}
      />
      <CameraRig focus={focus} />
    </>
  );
}

export default function InterviewRoom3D({ subject = '', phase = '', questionNo = 1, totalQuestions = 11, focus = 'carter', expression = 'smile', lite = false, fallback = null }) {
  const [can3D] = useState(() => deviceCanDo3D());
  const [failed, setFailed] = useState(false);
  if (lite || !can3D || failed) return fallback;
  return (
    <div className="room3d-wrap" role="img" aria-label="3D interview office: Reham sits opposite you at a desk">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.65, 2.9], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setFailed(true); });
        }}
      >
        <Suspense fallback={null}>
          <OfficeScene
            subject={subject}
            phase={phase}
            questionNo={questionNo}
            totalQuestions={totalQuestions}
            focus={focus}
            expression={expression}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
