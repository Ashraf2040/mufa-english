'use client';
// Reham in 3D — a stylised procedural teacher avatar built from Three.js
// primitives. Reham is a pretty American/English lady teacher: flowing
// honey-blonde hair (clearly uncovered, no head covering), warm friendly
// face with lashes and soft rose lips, smart-casual teal blazer, warm
// smile, blinking eyes, a mouth that moves while Reham speaks, and a
// gesture system (wave, open-hand explaining, nod + thumbs-up,
// hand-to-chin, beckoning, celebration) — all motion damped, so nothing
// snaps or jitters. The camera frames her BIG, head-and-shoulders, with
// the head never clipped.
//
// Ms. Carter (variant="carter") now has TWO renderers: the real,
// rigged GLB model in CarterGLB.js (Microsoft Rocketbox
// Female_Adult_07, MIT, 2.1 MB after meshopt — see
// public/models/LICENSE.md), used in the 3D interview room, and this
// procedural model as its fallback (and for the small standalone
// avatar). The procedural Carter matches her ORIGINAL look: hair tied
// back in a bun, glasses, darker blazer, lapels and collar.
//
// Reham (variant="mia") has the same two renderers: the real rigged
// GLB in RehamGLB.js (Microsoft Rocketbox Female_Adult_15, MIT,
// ~1.1 MB after meshopt — blonde hair and light-blue blouse to match
// the user's reference photo), used everywhere the standalone avatar
// and the meeting room show her, with this procedural model as the
// fallback (load failure, no WebGL, Lite mode, weak device).
//
// Lip-sync is APPROXIMATE: speechSynthesis exposes no audio analyser, so
// the mouth is driven from the spoken text itself — vowels open the mouth
// wider than consonants, cycling at speaking pace, nudged by the
// utterance `boundary` events when the browser fires them. The GLB
// Carter maps the same letters onto real Oculus viseme morph targets.
// It is a visual cue, not true phoneme-accurate lip-sync.
//
// Fallback: if WebGL is unavailable, the device looks slow
// (<= 4 CPU cores or <= 4 GB RAM), or Lite mode is on, the existing 2D
// MiaAvatar SVG (or the InterviewScene for Ms. Carter) is rendered
// instead — never a blank box.
import { useEffect, useRef, useState, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, useProgress } from '@react-three/drei';
import { MiaAvatar, InterviewScene, useIsSpeaking } from './Avatar';
import RehamGLB from './RehamGLB';

// True when this device is worth trying 3D on. Cheap enough to call on
// every render; the WebGL probe creates a throwaway context only.
export function deviceCanDo3D() {
  if (typeof window === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
  } catch (e) {
    return false;
  }
  // Only exclude clearly weak hardware. The previous bar (<=4 cores or
  // <=4 GB) wrongly pushed many iPhones — including ones that render
  // the room fine — into the flat 2D fallback, because iOS Safari
  // reports low core counts on some models and no deviceMemory at all.
  // The WebGL probe above is the real gate; a runtime failure still
  // falls back gracefully via the room's error boundary.
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 8;
  if (cores <= 2 || mem <= 2) return false;
  return true;
}

// Subscribes to the 'mufa-mia-speaking' CustomEvent dispatched from
// speak()/stopSpeak() in app/page.js. Keeps the live state in a ref so
// the animation loop can read it without re-rendering. Exported so the
// GLB Carter model (CarterGLB.js) can lip-sync from the same signal.
export function useSpeakingSignal() {
  const sig = useRef({ speaking: false, text: '', startedAt: 0, boundaryIndex: 0 });
  useEffect(() => {
    const h = (e) => {
      const d = e.detail || {};
      if (typeof d.text === 'string' && d.text) sig.current.text = d.text;
      if (typeof d.charIndex === 'number') sig.current.boundaryIndex = d.charIndex;
      if (d.speaking && !sig.current.speaking) sig.current.startedAt = performance.now();
      sig.current.speaking = !!d.speaking;
    };
    window.addEventListener('mufa-mia-speaking', h);
    return () => window.removeEventListener('mufa-mia-speaking', h);
  }, []);
  return sig;
}

// How wide the mouth opens for each letter (vowels wide, consonants
// narrow). Timed fallback: ~7 letters/second from the speaking start,
// nudged forward by boundary events when the browser fires them.
const MOUTH_OPEN = { a: 0.95, e: 0.65, i: 0.45, o: 0.85, u: 0.7 };
// Exported so the GLB Carter model (CarterGLB.js) can drive visemes
// from the same spoken text.
export function mouthTargetFor(sig, now) {
  const text = (sig.current.text || '').toLowerCase();
  if (!text) return 0.45;
  const elapsed = Math.max(0, now - sig.current.startedAt) / 1000;
  const idx = Math.min(
    text.length - 1,
    Math.max(sig.current.boundaryIndex || 0, Math.floor(elapsed * 7)),
  );
  const ch = text[idx] || ' ';
  if (MOUTH_OPEN[ch] !== undefined) return MOUTH_OPEN[ch];
  if (/[bcdfghjklmnpqrstvwxz]/.test(ch)) return 0.3;
  return 0.15; // spaces / punctuation: mouth nearly closed
}

// The letter being spoken right now (same timing as mouthTargetFor),
// so a GLB model can pick a viseme morph target per letter.
export function spokenLetterFor(sig, now) {
  const text = (sig.current.text || '').toLowerCase();
  if (!text) return ' ';
  const elapsed = Math.max(0, now - sig.current.startedAt) / 1000;
  const idx = Math.min(
    text.length - 1,
    Math.max(sig.current.boundaryIndex || 0, Math.floor(elapsed * 7)),
  );
  return text[idx] || ' ';
}

// Expressions drive the gesture system (both Reham and Ms. Carter share
// this model). One-shot gestures play once with a smooth in/out envelope
// and then settle back to idle; sustained ones hold while the expression
// is active. Every motion is damped (no snapping, no jitter) and timed
// to the speech/feedback, never random:
//   greeting   — warm wave on meeting the learner
//   explaining — open hands while talking (follows the speaking signal)
//   correct    — encouraging nod + thumbs-up
//   wrong / thinking — thoughtful hand-to-chin, concerned brows
//   listening  — gentle nod while the learner answers
//   your-turn  — short beckoning "your turn" gesture
//   celebrate  — small celebratory arms-up on a great score
//   smile      — idle, warm
const ONE_SHOT_GESTURES = { greeting: 2.8, 'your-turn': 2.4, celebrate: 2.6 };
const SUSTAINED_GESTURES = ['explaining', 'correct', 'wrong', 'thinking'];

// Shoulder-pivot targets for each gesture. `seated` poses the arms
// forward, resting on a desk (interview room); standing poses rest them
// at the sides. Rotations are in radians on the arm groups.
function gesturePose(type, t, speaking, seated) {
  const rest = seated
    ? { lx: -1.05, lz: 0.15, rx: -1.05, rz: -0.15 }
    : { lx: -0.12, lz: 0.28, rx: -0.12, rz: -0.28 };
  const sway = speaking ? Math.sin(t * 3.1) * 0.18 : 0;
  switch (type) {
    case 'greeting': return { ...rest, rx: -2.05, rz: -0.45 + Math.sin(t * 7) * 0.32 };
    case 'explaining': return { lx: -0.85 + sway, lz: 0.55, rx: -0.85 - sway, rz: -0.55 };
    case 'correct': return { ...rest, rx: -0.95, rz: -0.32 };
    case 'wrong':
    case 'thinking': return { ...rest, rx: -1.95, rz: -0.12 };
    case 'your-turn': return { ...rest, rx: -1.2 + Math.sin(t * 4) * 0.2, rz: -0.35 };
    case 'celebrate': return { lx: -2.3 + Math.sin(t * 5) * 0.15, lz: 0.65, rx: -2.3 - Math.sin(t * 5) * 0.15, rz: -0.65 };
    default: return rest;
  }
}

// The procedural teacher model. Shared by the standalone avatar and the
// meeting room (where Reham sits at the table). Faces +Z (toward camera).
// `seated` is used in the interview room: arms rest forward on the desk.
export function AvatarModel({ variant = 'mia', expression = 'smile', seated = false }) {
  const carter = variant === 'carter';
  const sig = useSpeakingSignal();
  const exprRef = useRef(expression);
  useEffect(() => { exprRef.current = expression; }, [expression]);

  const headRef = useRef();
  const bodyRef = useRef();
  const armLRef = useRef();
  const armRRef = useRef();
  const eyeLRef = useRef();
  const eyeRRef = useRef();
  const mouthRef = useRef();
  const smileRef = useRef();
  const browLRef = useRef();
  const browRRef = useRef();
  const mouthOpen = useRef(0);
  const blink = useRef({ next: 2, start: -1 });
  // Gesture + motion smoothing state. Everything below is damped with
  // THREE.MathUtils.damp so nothing snaps, jitters or jumps when the
  // expression or the speaking signal changes.
  const thumbRef = useRef();
  const gestureStart = useRef(-1);
  const gestureW = useRef(0);
  const smooth = useRef({ headX: 0, headY: 0, headZ: 0 });

  const skin = '#ffdcb0';
  // Reham (variant 'mia'): pretty American/English lady teacher —
  // flowing honey-blonde hair, uncovered, warm friendly face.
  // Ms. Carter: ORIGINAL look — grey-brown hair tied back in a bun,
  // glasses, darker blazer; clearly uncovered, distinct from Reham.
  const hairColor = carter ? '#6e5b4c' : '#c99a4b';
  // Reham's hair has a lower roughness so the key light gives it a soft
  // sheen; Ms. Carter's hair stays matte.
  const hairRough = carter ? 0.9 : 0.68;
  const blazer = carter ? '#134e4a' : '#0f766e';
  const buttonColor = carter ? '#f59e0b' : '#fb7185';

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const expr = exprRef.current;
    const speaking = sig.current.speaking;
    // Clamp the frame delta so a hitch (tab switch, slow frame) can
    // never teleport the avatar — motion stays smooth and stable.
    const dt = Math.min(delta || 0.016, 0.05);
    const s = smooth.current;

    // Breathing: subtle chest scale.
    if (bodyRef.current) {
      const b = 1 + Math.sin(t * 1.4) * 0.015;
      bodyRef.current.scale.set(b, 1 + Math.sin(t * 1.4) * 0.02, b);
      // Gentle weight shift: the torso sways almost imperceptibly, so
      // she reads as a real person sitting, not a statue.
      bodyRef.current.rotation.y = Math.sin(t * 0.5) * 0.02;
      bodyRef.current.rotation.z = Math.sin(t * 0.4) * 0.008;
    }
    // Head: gentle look-around, damped toward its target every frame.
    // Kept slow and small — a calm, natural gaze, not a restless scan.
    // Encouraging nod on "correct"/"celebrate", soft nods while
    // "listening", gentle tilt + concerned brows on "wrong"/"thinking".
    if (headRef.current) {
      const nod = (expr === 'correct' || expr === 'celebrate') ? Math.max(0, Math.sin(t * 2.4)) * 0.16 : 0;
      const listenNod = expr === 'listening' ? Math.pow(Math.max(0, Math.sin(t * 1.6)), 3) * 0.09 : 0;
      s.headX = THREE.MathUtils.damp(s.headX, Math.sin(t * 0.6) * 0.04 + nod + listenNod, 4, dt);
      s.headY = THREE.MathUtils.damp(s.headY, Math.sin(t * 0.45) * 0.1 + (speaking ? Math.sin(t * 1.2) * 0.05 : 0), 4, dt);
      s.headZ = THREE.MathUtils.damp(s.headZ, (expr === 'wrong' || expr === 'thinking') ? 0.1 : expr === 'greeting' ? 0.06 : Math.sin(t * 0.3) * 0.02, 4, dt);
      headRef.current.rotation.set(s.headX, s.headY, s.headZ);
    }
    // Blinking: ~every 2-5s, lids shut for ~180ms.
    const b = blink.current;
    if (b.start < 0 && now / 1000 > b.next) b.start = now / 1000;
    let eyeScale = 1;
    if (b.start >= 0) {
      const p = (now / 1000 - b.start) / 0.18;
      if (p >= 1) { b.start = -1; b.next = now / 1000 + 2 + Math.random() * 3; }
      else eyeScale = 1 - Math.sin(Math.PI * Math.min(p, 1)) * 0.92;
    }
    if (eyeLRef.current) eyeLRef.current.scale.set(1, eyeScale, 1);
    if (eyeRRef.current) eyeRRef.current.scale.set(1, eyeScale, 1);
    // Eyebrows: raised/inward on "wrong".
    if (browLRef.current) browLRef.current.rotation.z = expr === 'wrong' || expr === 'thinking' ? 0.4 : expr === 'correct' ? -0.08 : 0;
    if (browRRef.current) browRRef.current.rotation.z = expr === 'wrong' || expr === 'thinking' ? -0.4 : expr === 'correct' ? 0.08 : 0;
    // Mouth: timed phoneme-ish cycling while speaking, closed otherwise.
    const target = speaking ? mouthTargetFor(sig, now) : 0.06;
    mouthOpen.current = THREE.MathUtils.damp(mouthOpen.current, target, 12, dt);
    const open = mouthOpen.current;
    if (mouthRef.current) {
      mouthRef.current.scale.set(0.55 + open * 0.55, Math.max(0.06, open), 0.35);
      mouthRef.current.visible = open > 0.08;
    }
    if (smileRef.current) smileRef.current.visible = expr !== 'wrong' && open < 0.35;
    // Gestures: one-shots play once with a smooth sin envelope, then
    // settle back to rest; sustained gestures hold while the expression
    // is active; "explaining" follows the speaking signal. The blend
    // weight is damped, and every arm rotation is damped toward its
    // blended target — gestures ease in and out and never clip through
    // the body (all poses keep the hands in front of the torso).
    let gwTarget = 0;
    const oneShotDur = ONE_SHOT_GESTURES[expr];
    if (oneShotDur) {
      if (gestureStart.current < 0) gestureStart.current = t;
      const p = (t - gestureStart.current) / oneShotDur;
      if (p >= 1) gestureStart.current = -1;
      else gwTarget = Math.sin(Math.PI * Math.min(Math.max(p, 0), 1));
    } else {
      gestureStart.current = -1;
      if (SUSTAINED_GESTURES.includes(expr)) gwTarget = speaking || expr !== 'explaining' ? 1 : 0.25;
    }
    gestureW.current = THREE.MathUtils.damp(gestureW.current, gwTarget, 8, dt);
    const gw = gestureW.current;
    const pose = gesturePose(expr, t, speaking, seated);
    const rest = gesturePose('idle', t, speaking, seated);
    const blend = (a, c) => a + (c - a) * gw;
    if (armRRef.current) {
      armRRef.current.rotation.x = THREE.MathUtils.damp(armRRef.current.rotation.x, blend(rest.rx, pose.rx), 6, dt);
      armRRef.current.rotation.z = THREE.MathUtils.damp(armRRef.current.rotation.z, blend(rest.rz, pose.rz), 6, dt);
    }
    if (armLRef.current) {
      armLRef.current.rotation.x = THREE.MathUtils.damp(armLRef.current.rotation.x, blend(rest.lx, pose.lx), 6, dt);
      armLRef.current.rotation.z = THREE.MathUtils.damp(armLRef.current.rotation.z, blend(rest.lz, pose.lz), 6, dt);
    }
    // Thumbs-up: shown while the "correct"/"celebrate" gesture is up.
    if (thumbRef.current) thumbRef.current.visible = (expr === 'correct' || expr === 'celebrate') && gw > 0.4;
  });

  return (
    <group>
      {/* soft ground disc — receives the key light's soft shadow */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[1.15, 40]} />
        <meshStandardMaterial color="#ccfbf1" />
      </mesh>
      <group ref={bodyRef}>
        {/* neck — slimmer and a touch longer on Carter, so the head
            sits on a neck instead of on the shoulders (doll look) */}
        <mesh position={[0, carter ? 1.16 : 1.18, 0]}><cylinderGeometry args={carter ? [0.09, 0.11, 0.28, 16] : [0.11, 0.13, 0.22, 16]} /><meshStandardMaterial color={skin} /></mesh>
        {/* torso / blazer — broader shoulders on Carter so the head
            reads small and adult next to them, not as wide as them */}
        <mesh castShadow position={[0, 0.55, 0]} scale={[1, 1, 0.78]}>
          <cylinderGeometry args={carter ? [0.4, 0.52, 0.95, 24] : [0.36, 0.52, 0.95, 24]} />
          <meshStandardMaterial color={blazer} roughness={0.7} />
        </mesh>
        {/* shoulders */}
        <mesh position={[0, 1.0, 0]} scale={carter ? [1.45, 0.5, 0.9] : [1.3, 0.55, 0.85]}>
          <sphereGeometry args={carter ? [0.46, 24, 16] : [0.42, 24, 16]} />
          <meshStandardMaterial color={blazer} roughness={0.7} />
        </mesh>
        {/* white shirt V + button */}
        <mesh position={[0, 0.96, 0.3]} rotation={[0.12, 0, 0]}>
          <coneGeometry args={[0.15, 0.3, 3]} />
          <meshStandardMaterial color="#ffffff" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.72, 0.38]}>
          <sphereGeometry args={[0.04, 12, 8]} />
          <meshStandardMaterial color={buttonColor} roughness={0.4} />
        </mesh>
        {/* arms */}
        <group ref={armLRef} position={[-0.48, 0.98, 0]}>
          <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.09, 0.08, 0.56, 12]} /><meshStandardMaterial color={blazer} roughness={0.7} /></mesh>
          <mesh position={[0, -0.6, 0]}><sphereGeometry args={[0.1, 12, 10]} /><meshStandardMaterial color={skin} /></mesh>
        </group>
        <group ref={armRRef} position={[0.48, 0.98, 0]}>
          <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.09, 0.08, 0.56, 12]} /><meshStandardMaterial color={blazer} roughness={0.7} /></mesh>
          <mesh position={[0, -0.6, 0]}><sphereGeometry args={[0.1, 12, 10]} /><meshStandardMaterial color={skin} /></mesh>
          {/* thumb: only visible during the thumbs-up gesture */}
          <mesh ref={thumbRef} position={[0.07, -0.5, 0.07]} rotation={[0, 0, -0.6]} visible={false}>
            <cylinderGeometry args={[0.024, 0.03, 0.15, 8]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </group>
        {/* Ms. Carter: blazer lapels, white collar, second button */}
        {carter && (
          <>
            <mesh position={[-0.14, 0.86, 0.37]} rotation={[0, 0, 0.5]}>
              <boxGeometry args={[0.09, 0.34, 0.02]} />
              <meshStandardMaterial color="#0c3833" roughness={0.7} />
            </mesh>
            <mesh position={[0.14, 0.86, 0.37]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.09, 0.34, 0.02]} />
              <meshStandardMaterial color="#0c3833" roughness={0.7} />
            </mesh>
            <mesh position={[-0.08, 1.12, 0.32]} rotation={[0, 0, 0.45]}>
              <boxGeometry args={[0.15, 0.035, 0.02]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            <mesh position={[0.08, 1.12, 0.32]} rotation={[0, 0, -0.45]}>
              <boxGeometry args={[0.15, 0.035, 0.02]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.56, 0.39]}>
              <sphereGeometry args={[0.035, 12, 8]} />
              <meshStandardMaterial color={buttonColor} roughness={0.4} />
            </mesh>
          </>
        )}
      </group>
      <group ref={headRef} position={[0, 0, 0]}>
        {/* hair: back mass + top cap (both ladies). On Carter the cap
            is smaller and hugs the skull — the old oversized cap is
            what made her read as a helmeted doll. */}
        <mesh position={[0, 1.38, -0.26]} scale={carter ? [0.92, 1.1, 0.65] : [1, 1.25, 0.7]}>
          <sphereGeometry args={[0.5, 24, 16]} />
          <meshStandardMaterial color={hairColor} roughness={hairRough} />
        </mesh>
        <mesh position={[0, 1.66, -0.05]} scale={carter ? [0.94, 0.85, 0.95] : [0.92, 0.92, 0.95]}>
          <sphereGeometry args={carter ? [0.5, 24, 16] : [0.56, 24, 16]} />
          <meshStandardMaterial color={hairColor} roughness={hairRough} />
        </mesh>
        <mesh position={[0, 1.86, 0.06]} scale={carter ? [0.92, 0.52, 0.88] : [0.95, 0.38, 0.9]}>
          <sphereGeometry args={carter ? [0.44, 24, 16] : [0.5, 24, 16]} />
          <meshStandardMaterial color={hairColor} roughness={hairRough} />
        </mesh>
        {/* Reham: flowing shoulder-length hair — long side locks that
            fall past the shoulders, a side-swept fringe, and a lighter
            highlight strand. Clearly uncovered, no head covering. */}
        {!carter && (
          <>
            <mesh position={[-0.5, 1.12, 0.08]} scale={[0.38, 1.9, 0.55]}>
              <sphereGeometry args={[0.28, 16, 12]} />
              <meshStandardMaterial color={hairColor} roughness={hairRough} />
            </mesh>
            <mesh position={[0.5, 1.12, 0.08]} scale={[0.38, 1.9, 0.55]}>
              <sphereGeometry args={[0.28, 16, 12]} />
              <meshStandardMaterial color={hairColor} roughness={hairRough} />
            </mesh>
            {/* side-swept fringe across the forehead */}
            <mesh position={[0.12, 1.84, 0.3]} scale={[0.88, 0.36, 0.6]}>
              <sphereGeometry args={[0.5, 24, 16]} />
              <meshStandardMaterial color={hairColor} roughness={hairRough} />
            </mesh>
            {/* lighter highlight strand */}
            <mesh position={[0.44, 1.3, 0.26]} scale={[0.12, 1.25, 0.2]}>
              <sphereGeometry args={[0.28, 12, 10]} />
              <meshStandardMaterial color="#e3b96f" roughness={hairRough} />
            </mesh>
          </>
        )}
        {carter && (
          <>
            {/* hair tied back in a bun, like the ORIGINAL Carter:
                a neat bun at the back of the head, no side locks,
                no fringe, no earrings. Clearly uncovered, no head
                covering — matches the Female_Adult_07 GLB. */}
            <mesh position={[0, 1.74, -0.44]}>
              <sphereGeometry args={[0.17, 16, 12]} />
              <meshStandardMaterial color={hairColor} roughness={hairRough} />
            </mesh>
          </>
        )}
        {/* face — both ladies are gently oval now (Carter 0.90 x 1.06),
            not round doll balls; Carter's face is smaller, so she reads
            as a grown woman, not a doll. */}
        <mesh castShadow position={[0, 1.55, 0]} scale={carter ? [0.9, 1.06, 0.94] : [0.88, 1.08, 0.96]}>
          <sphereGeometry args={carter ? [0.46, 32, 24] : [0.52, 32, 24]} />
          <meshStandardMaterial color={skin} roughness={0.6} />
        </mesh>
        {/* ears + coral earrings (Reham) */}
        <mesh position={carter ? [-0.43, 1.55, 0] : [-0.5, 1.55, 0]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={skin} /></mesh>
        <mesh position={carter ? [0.43, 1.55, 0] : [0.5, 1.55, 0]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={skin} /></mesh>
        {!carter && (
          <>
            <mesh position={[-0.54, 1.46, 0.05]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#fb7185" /></mesh>
            <mesh position={[0.54, 1.46, 0.05]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#fb7185" /></mesh>
          </>
        )}
        {/* eyes — with a tiny catchlight dot so the eyes look wet and alive.
            Both ladies are adult-proportioned now (smaller, less bulging),
            not doll eyes. Carter's whites sit proud of the face surface
            so the eyes read open, not half-closed slits. */}
        <group ref={eyeLRef} position={carter ? [-0.16, 1.62, 0.41] : [-0.18, 1.62, 0.45]}>
          <mesh><sphereGeometry args={carter ? [0.068, 16, 12] : [0.062, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 0, 0.055]}><sphereGeometry args={carter ? [0.034, 12, 10] : [0.032, 12, 10]} /><meshStandardMaterial color="#134e4a" /></mesh>
          <mesh position={[0.018, 0.022, 0.075]}><sphereGeometry args={carter ? [0.013, 8, 8] : [0.012, 8, 8]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
        </group>
        <group ref={eyeRRef} position={carter ? [0.16, 1.62, 0.41] : [0.18, 1.62, 0.45]}>
          <mesh><sphereGeometry args={carter ? [0.068, 16, 12] : [0.062, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 0, 0.055]}><sphereGeometry args={carter ? [0.034, 12, 10] : [0.032, 12, 10]} /><meshStandardMaterial color="#134e4a" /></mesh>
          <mesh position={[0.018, 0.022, 0.075]}><sphereGeometry args={carter ? [0.013, 8, 8] : [0.012, 8, 8]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
        </group>
        {/* eyebrows — slim on both ladies; Carter's are grey-brown
            to match her tied-back hair */}
        <mesh ref={browLRef} position={carter ? [-0.16, 1.75, 0.42] : [-0.19, 1.78, 0.46]}>
          <boxGeometry args={carter ? [0.13, 0.02, 0.02] : [0.14, 0.02, 0.015]} />
          <meshStandardMaterial color={carter ? '#5b4a38' : hairColor} />
        </mesh>
        <mesh ref={browRRef} position={carter ? [0.16, 1.75, 0.42] : [0.19, 1.78, 0.46]}>
          <boxGeometry args={carter ? [0.13, 0.02, 0.02] : [0.14, 0.02, 0.015]} />
          <meshStandardMaterial color={carter ? '#5b4a38' : hairColor} />
        </mesh>
        {/* nose — smaller on Carter */}
        <mesh position={[0, 1.52, carter ? 0.42 : 0.5]} scale={[0.7, 1, 0.7]}>
          <sphereGeometry args={carter ? [0.038, 10, 8] : [0.05, 10, 8]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        {/* smile arc (hidden while the mouth is open or on "wrong") —
            thin and muted rose on both, not a red clown smile. */}
        <mesh ref={smileRef} position={[0, 1.38, carter ? 0.4 : 0.47]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={carter ? [0.08, 0.012, 8, 24, Math.PI] : [0.09, 0.014, 8, 24, Math.PI]} />
          <meshStandardMaterial color={carter ? '#8a3b4d' : '#a34a55'} />
        </mesh>
        {/* open mouth: dark, scales with the speaking signal */}
        <mesh ref={mouthRef} position={[0, 1.37, carter ? 0.4 : 0.46]}>
          <sphereGeometry args={carter ? [0.085, 16, 12] : [0.11, 16, 12]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
        </mesh>
        {/* cheeks — Reham's blush is barely-there, not doll pink.
            Carter gets none: the pink circles were a big part of the
            doll look. */}
        {!carter && (
          <>
            <mesh position={[-0.3, 1.47, 0.42]} scale={[1, 0.7, 0.4]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#fb7185" transparent opacity={0.18} />
            </mesh>
            <mesh position={[0.3, 1.47, 0.42]} scale={[1, 0.7, 0.4]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#fb7185" transparent opacity={0.18} />
            </mesh>
          </>
        )}
        {/* glasses (Ms. Carter) — thin elegant frames now: small round
            lenses, hairline slate rims, no more giant dark goggles.
            They sit just in front of the eyes (z 0.48). */}
        {carter && (
          <group>
            <mesh position={[-0.16, 1.62, 0.48]}>
              <torusGeometry args={[0.085, 0.007, 8, 24]} />
              <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0.16, 1.62, 0.48]}>
              <torusGeometry args={[0.085, 0.007, 8, 24]} />
              <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.62, 0.48]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.13, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[-0.26, 1.62, 0.4]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.005, 0.005, 0.18, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0.26, 1.62, 0.4]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.005, 0.005, 0.18, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
            </mesh>
          </group>
        )}
        {/* eyelashes + lips — both ladies now have finer lashes and
            small muted-rose lips, not big red doll lips. */}
        <group>
            <mesh position={carter ? [-0.16, 1.715, 0.43] : [-0.19, 1.72, 0.47]} rotation={[0, 0, 0.15]}>
              <boxGeometry args={carter ? [0.11, 0.013, 0.015] : [0.09, 0.012, 0.015]} />
              <meshStandardMaterial color={carter ? '#1c1917' : '#3f2d20'} />
            </mesh>
            <mesh position={carter ? [0.16, 1.715, 0.43] : [0.19, 1.72, 0.47]} rotation={[0, 0, -0.15]}>
              <boxGeometry args={carter ? [0.11, 0.013, 0.015] : [0.09, 0.012, 0.015]} />
              <meshStandardMaterial color={carter ? '#1c1917' : '#3f2d20'} />
            </mesh>
            <mesh position={[0, carter ? 1.41 : 1.415, carter ? 0.4 : 0.475]} scale={carter ? [1.05, 0.32, 0.4] : [1.1, 0.32, 0.45]}>
              <sphereGeometry args={[0.075, 14, 10]} />
              <meshStandardMaterial color={carter ? '#a85a68' : '#b06a70'} roughness={0.5} />
            </mesh>
            <mesh position={[0, carter ? 1.345 : 1.335, carter ? 0.4 : 0.475]} scale={carter ? [0.95, 0.35, 0.4] : [0.95, 0.35, 0.45]}>
              <sphereGeometry args={[0.07, 14, 10]} />
              <meshStandardMaterial color={carter ? '#c98a92' : '#c98f92'} roughness={0.5} />
            </mesh>
          </group>
      </group>
    </group>
  );
}

// Progress bar shown (via drei Html) while anything in the scene is
// still loading. With the procedural model there are no external assets,
// so this appears only briefly — the dynamic import itself shows the 2D
// avatar as its loading placeholder (see page.js).
function SceneLoader() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <Html center zIndexRange={[20, 0]}>
      <div className="mia3d-loading" role="status" aria-label="Loading 3D avatar">
        <div className="mia3d-loading-label">Loading 3D Reham… {Math.round(progress)}%</div>
        <div className="mia3d-progress"><i style={{ width: `${progress}%` }} /></div>
      </div>
    </Html>
  );
}

// Wrapper: 2D fallback on Lite mode / slow devices / no WebGL / context
// loss, otherwise the live 3D canvas. `size` is the square box in px.
// Reham as her REAL photo: circular portrait with a soft breathing
// motion and a speaking glow ring (driven by the shared voice signal).
// The owner asked for her real picture everywhere instead of any 3D
// or cartoon Reham.
export function RehamPhoto({ size = 96 }) {
  const speaking = useIsSpeaking();
  return (
    <div role="img" aria-label="Reham, your English coach" style={{ width: size, height: size, position: 'relative', flexShrink: 0 }}>
      <style>{`
        @keyframes reham-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }
        @keyframes reham-glow { 0%,100% { box-shadow: 0 0 0 3px rgba(45,212,191,.55), 0 0 14px 2px rgba(45,212,191,.35); } 50% { box-shadow: 0 0 0 4px rgba(45,212,191,.95), 0 0 22px 5px rgba(45,212,191,.55); } }
      `}</style>
      <img
        src="/avatars/circle512.webp"
        onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = '/avatars/brand512.png'; } }}
        alt="Reham, your English coach"
        style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '3px solid #ffffff', boxShadow: speaking ? undefined : '0 4px 14px rgba(15,23,42,.18)', animation: speaking ? 'reham-glow 1.15s ease-in-out infinite' : 'reham-breathe 4.2s ease-in-out infinite', display: 'block' }}
      />
    </div>
  );
}

export default function Mia3D({ variant = 'mia', expression = 'smile', size = 96, lite = false }) {
  // Reham is her real photo everywhere in the app — never 3D or cartoon.
  if (variant === 'mia') return <RehamPhoto size={size} />;
  // Lazy initial state: this component is dynamically imported with
  // ssr:false, so window exists on first render — no 2D flash.
  const [can3D] = useState(() => deviceCanDo3D());
  const [failed, setFailed] = useState(false);

  const fallback = variant === 'carter'
    ? <InterviewScene />
    : <MiaAvatar size={size} />;
  if (lite || !can3D || failed) return fallback;

  return (
    <div className="mia3d-wrap" style={{ width: size, height: size }} role="img" aria-label={variant === 'carter' ? 'Ms. Carter, your interviewer, in 3D' : 'Reham, your English coach, in 3D'}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.3, 4.3], fov: 36 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl, camera }) => {
          // Frame the whole teacher: her head tops out near y≈2.1 and her
          // feet are at y≈0, so aim the camera at her middle (y≈1.05)
          // instead of the default origin — otherwise the head is clipped.
          camera.lookAt(0, 1.05, 0);
          gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setFailed(true); });
        }}
      >
        {/* Warm three-point light: a soft warm key with a gentle shadow,
            a cool fill from the other side, a warm rim from behind so
            the hair edges glow, plus hemisphere light so the skin
            never goes flat or grey. */}
        <ambientLight intensity={0.55} />
        <hemisphereLight args={['#ffffff', '#f0e2cf', 0.55]} />
        <directionalLight position={[2, 4, 3]} intensity={1.15} color="#fff2e0" castShadow shadow-mapSize-width={512} shadow-mapSize-height={512} />
        <directionalLight position={[-2, 2, 2]} intensity={0.35} color="#dff3ff" />
        <directionalLight position={[-1, 3, -3]} intensity={0.5} color="#fde68a" />
        <Suspense fallback={null}>
          {variant === 'mia' ? (
            // Real Reham, bust close-up: the GLB is 1.7 units tall with
            // her face centre near y≈1.58, so scale 4.2 / y −5.08 puts
            // her face where the procedural face was (y≈1.55) and her
            // head top near y≈2.06 — same hero framing, realistic
            // proportions. Falls back to the procedural Reham inside
            // RehamGLB if the model fails to load.
            <group position={[0, -5.08, 0]} scale={4.2}>
              <RehamGLB expression={expression} />
            </group>
          ) : (
            <AvatarModel variant={variant} expression={expression} />
          )}
          <SceneLoader />
        </Suspense>
      </Canvas>
    </div>
  );
}
