'use client';
// Live Call Room in 3D — a bright virtual meeting room: floor, back wall
// with a topic screen, a large table, chairs, Reham (the procedural 3D
// teacher from Mia3D.js) seated at the table facing the camera, and
// simple 3D seats for "You" and study-group members with name tags and a
// glowing ring on whoever is speaking.
//
// The camera orbits slowly (OrbitControls autoRotate) and drifts its
// focus toward the active speaker. On Lite mode, slow devices, or no
// WebGL, the `fallback` node (the existing 2D tile layout) is rendered
// instead. Responsive: the canvas is 100% wide, ~280px tall, so it fits
// a 390px phone.
import { useRef, useState, Suspense, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { deviceCanDo3D } from './Mia3D';

const SEAT_COLORS = ['#fb7185', '#f59e0b', '#38bdf8'];
const SKINS = ['#ffdcb0', '#fcd9b8', '#eab892'];

// One seated group member: head + hair + body on a chair, name tag
// above, and a pulsing ring when they are the active speaker.
function MemberSeat({ name, position, rotationY, color, skin, active }) {
  const ringRef = useRef();
  useFrame((state) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      ringRef.current.scale.set(s, s, s);
    }
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* chair */}
      <mesh position={[0, 0.28, -0.12]}><boxGeometry args={[0.55, 0.08, 0.5]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.55, -0.34]}><boxGeometry args={[0.55, 0.6, 0.07]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[-0.22, 0.14, -0.12]}><boxGeometry args={[0.06, 0.28, 0.06]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      <mesh position={[0.22, 0.14, -0.12]}><boxGeometry args={[0.06, 0.28, 0.06]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      {/* body */}
      <mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.2, 0.26, 0.55, 16]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh>
      {/* head */}
      <mesh position={[0, 1.08, 0]}><sphereGeometry args={[0.21, 20, 16]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>
      <mesh position={[0, 1.2, -0.04]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.22, 20, 16]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {/* speaking highlight */}
      {active && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.9} />
        </mesh>
      )}
      <Html position={[0, 1.55, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
        <div className="room-tag">{name}</div>
      </Html>
    </group>
  );
}

// "You" seat: near side of the table, back to the camera.
function YouSeat({ active }) {
  const ringRef = useRef();
  useFrame((state) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      ringRef.current.scale.set(s, s, s);
    }
  });
  return (
    <group position={[1.0, 0, 1.6]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.28, -0.12]}><boxGeometry args={[0.55, 0.08, 0.5]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.55, -0.34]}><boxGeometry args={[0.55, 0.6, 0.07]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.2, 0.26, 0.55, 16]} /><meshStandardMaterial color="#0f766e" roughness={0.7} /></mesh>
      <mesh position={[0, 1.08, 0]}><sphereGeometry args={[0.21, 20, 16]} /><meshStandardMaterial color="#ffdcb0" roughness={0.6} /></mesh>
      <mesh position={[0, 1.2, -0.04]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.22, 20, 16]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.9} />
      </mesh>
      {active && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.9} />
        </mesh>
      )}
      <Html position={[0, 1.45, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
        <div className="room-tag you">🎙️ You{active ? ' — speaking' : ''}</div>
      </Html>
    </group>
  );
}

// Slowly drifts the OrbitControls target toward the active speaker so
// the camera leans in on whoever is talking.
function CameraRig({ activeSpeaker }) {
  const controls = useThree((s) => s.controls);
  const target = useRef({ x: 0, y: 1, z: 0 });
  useFrame(() => {
    if (!controls) return;
    const spots = { mia: [0, 1.1, -1.35], you: [1.0, 1.1, 1.6] };
    const spot = spots[activeSpeaker] || spots.mia;
    target.current.x += (spot[0] - target.current.x) * 0.02;
    target.current.y += (spot[1] - target.current.y) * 0.02;
    target.current.z += (spot[2] - target.current.z) * 0.02;
    controls.target.set(target.current.x, target.current.y, target.current.z);
  });
  return null;
}

// Wall screen: the topic is drawn onto a canvas texture on the screen
// itself, so the text can never overflow the screen box the way a
// floating HTML overlay could (HTML overlay scaling depends on camera
// distance and viewport size).
function useScreenTexture(topic) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#0f766e';
    g.fillRect(0, 0, 1024, 320);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '700 56px sans-serif';
    g.fillText('📞  Live Call', 512, 88);
    g.font = '700 52px sans-serif';
    const words = String(topic || 'English conversation').split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > 920 && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((l, i) => g.fillText(l, 512, 175 + i * 64));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [topic]);
}

function RoomScene({ members, activeSpeaker, topic }) {
  const screenTexture = useScreenTexture(topic);
  const miaRing = useRef();
  useFrame((state) => {
    if (miaRing.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      miaRing.current.scale.set(s, s, s);
    }
  });
  // Up to 3 member seats: left side, right side, near side.
  const spots = [
    { position: [-1.45, 0, 0.15], rotationY: Math.PI / 2 },
    { position: [1.45, 0, 0.15], rotationY: -Math.PI / 2 },
    { position: [-0.95, 0, 1.35], rotationY: Math.PI },
  ];
  return (
    <>
      {/* Warm three-point light, matching the standalone avatar:
          warm key with soft shadows, cool fill, warm rim, hemisphere
          so skin never goes flat. */}
      <ambientLight intensity={0.6} />
      <hemisphereLight args={['#ffffff', '#f0e2cf', 0.5]} />
      <directionalLight position={[3, 6, 4]} intensity={1.2} color="#fff2e0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <directionalLight position={[-3, 3, 2]} intensity={0.45} color="#dff3ff" />
      <directionalLight position={[-1, 3, -3]} intensity={0.4} color="#fde68a" />
      {/* room shell */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#e6f7f3" />
      </mesh>
      <mesh position={[0, 2, -3]}>
        <planeGeometry args={[12, 4]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.55, -2.98]}>
        <boxGeometry args={[12, 0.18, 0.05]} />
        <meshStandardMaterial color="#0f766e" />
      </mesh>
      {/* wall screen with the call topic — texture drawn on the screen,
          so the text always fits inside the teal box. */}
      <mesh position={[0, 2.75, -2.92]}>
        <planeGeometry args={[4.6, 1.44]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.75, -2.96]}>
        <boxGeometry args={[4.8, 1.6, 0.06]} />
        <meshStandardMaterial color="#0b5e57" roughness={0.4} />
      </mesh>
      {/* teal rug under the table, for a warmer, brighter room */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.1]}>
        <circleGeometry args={[2.6, 40]} />
        <meshStandardMaterial color="#99f6e4" roughness={0.9} />
      </mesh>
      {/* table */}
      <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[3.6, 0.1, 1.5]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[3.64, 0.04, 1.54]} />
        <meshStandardMaterial color="#14b8a6" />
      </mesh>
      {[[-1.6, -0.6], [1.6, -0.6], [-1.6, 0.6], [1.6, 0.6]].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.36, z]}>
          <cylinderGeometry args={[0.05, 0.05, 0.72, 10]} />
          <meshStandardMaterial color="#0f766e" />
        </mesh>
      ))}
      {/* Reham at the far side, seated on a chair — the REAL rigged
          GLB now (RehamGLB.js), BIG in frame: inner scale 1.25 puts
          her head top near y≈1.78 above the table (top y≈0.83), same
          as the procedural model before. The table hides her legs;
          her arms hang at her sides behind the table (the rig's rest
          pose — no rigged hand gestures, as with Ms. Carter), so the
          procedural Reham (arms resting on the table) is what you see
          if the GLB fails to load. */}
      {/* Reham as her real photo on a warm call tile at her seat — the
          owner asked for her real picture everywhere, no 3D Reham. */}
      <Html position={[0, 1.15, -1.35]} center distanceFactor={6} zIndexRange={[10, 0]}>
        <div style={{ width: 150, borderRadius: 14, overflow: 'hidden', boxShadow: activeSpeaker === 'mia' ? '0 0 0 3px rgba(74,222,128,.9), 0 8px 22px rgba(0,0,0,.3)' : '0 8px 22px rgba(0,0,0,.3)', background: '#fdf8f0', border: '3px solid #ffffff' }}>
          <img src="/avatars/face512.png" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = '/avatars/brand512.png'; } }} alt="Reham, your coach" style={{ width: '100%', display: 'block', objectFit: 'cover' }} />
          <div style={{ fontSize: 11, fontWeight: 800, textAlign: 'center', padding: '3px 0', color: '#0f172a', background: '#ffffff' }}>Reham — host{activeSpeaker === 'mia' ? ' · speaking' : ''}</div>
        </div>
      </Html>
      {/* Reham's chair (behind her, mostly hidden by the table) */}
      <mesh position={[0, 0.28, -1.62]}><boxGeometry args={[0.55, 0.08, 0.5]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[0, 0.55, -1.84]}><boxGeometry args={[0.55, 0.6, 0.07]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      {activeSpeaker === 'mia' && (
        <mesh ref={miaRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -1.35]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.9} />
        </mesh>
      )}
      <Html position={[0, 1.78, -1.35]} center distanceFactor={10} zIndexRange={[10, 0]}>
        <div className="room-tag mia"><img src="/avatars/brand128.png" alt="" className="tag-avatar" />Reham — host{activeSpeaker === 'mia' ? ' — speaking' : ''}</div>
      </Html>
      {/* You + members */}
      <YouSeat active={activeSpeaker === 'you'} />
      {members.slice(0, 3).map((name, i) => (
        <MemberSeat
          key={i}
          name={name}
          position={spots[i].position}
          rotationY={spots[i].rotationY}
          color={SEAT_COLORS[i % SEAT_COLORS.length]}
          skin={SKINS[i % SKINS.length]}
          active={false}
        />
      ))}
      <OrbitControls
        makeDefault
        autoRotate
        autoRotateSpeed={0.3}
        enablePan={false}
        minDistance={2.8}
        maxDistance={5.5}
        maxPolarAngle={1.45}
        target={[0, 1, 0]}
      />
      <CameraRig activeSpeaker={activeSpeaker} />
    </>
  );
}

export default function MeetingRoom3D({ members = [], activeSpeaker = 'mia', topic = '', lite = false, fallback = null }) {
  const [can3D] = useState(() => deviceCanDo3D());
  const [failed, setFailed] = useState(false);
  if (lite || !can3D || failed) return fallback;
  return (
    <div className="room3d-wrap" role="img" aria-label="3D live call room: Reham hosts at the table">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 2.0, 4.6], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setFailed(true); });
        }}
      >
        <Suspense fallback={null}>
          <RoomScene members={members} activeSpeaker={activeSpeaker} topic={topic} />
        </Suspense>
      </Canvas>
    </div>
  );
}
