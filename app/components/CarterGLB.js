'use client';
// Ms. Carter as a REAL rigged 3D human — Microsoft Rocketbox
// "Female_Adult_07", MIT licensed (see public/models/LICENSE.md):
// the ORIGINAL Carter — brown hair tied back, glasses, darker blazer;
// clearly uncovered, distinct from Reham.
// Pre-converted ananya.glb from the MIT-licensed react-ai-voice-avatar
// project (same Rocketbox source), re-compressed with gltf-transform
// optimize (textures 1024px, meshopt) to a 2.1 MB GLB.
// The model carries 67 morph targets: 15 Oculus visemes
// (viseme_aa/E/I/O/U/PP/FF/TH/DD/kk/CH/SS/nn/RR/sil) plus the full
// ARKit set (jawOpen, eyeBlinkLeft/Right, mouthSmileLeft/Right,
// browInnerUp, ...). Lip-sync maps the spoken letters (same timing as
// the procedural avatar) onto those visemes; blinking, smiling and
// brow motion use the ARKit targets; nods/tilts move the Head bone.
//
// If the GLB fails to load or decode (e.g. no meshopt support), the
// error boundary below renders the procedural Carter from Mia3D.js
// instead — never a blank box.
import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import { AvatarModel, mouthTargetFor, spokenLetterFor, useSpeakingSignal } from './Mia3D';

const GLB_URL = '/models/ms-carter.glb';
// Served by the /api/model route (next.config rewrites
// /models/ms-carter.glb to it): the 2.1 MB GLB is shipped as 24 static
// parts under /models/parts/ and reassembled server-side, because a
// single 1.9 MB file cannot be uploaded through the available deploy
// tooling in one piece. If the model fails to load, the error boundary
// below renders the procedural Carter — never a blank box.

// Spoken letter -> Oculus viseme morph target.
const VISEME_FOR_LETTER = {
  a: 'viseme_aa', e: 'viseme_E', i: 'viseme_I', o: 'viseme_O', u: 'viseme_U',
  b: 'viseme_PP', p: 'viseme_PP', m: 'viseme_PP',
  f: 'viseme_FF', v: 'viseme_FF',
  t: 'viseme_DD', d: 'viseme_DD',
  k: 'viseme_kk', g: 'viseme_kk',
  s: 'viseme_SS', z: 'viseme_SS', c: 'viseme_SS',
  n: 'viseme_nn', l: 'viseme_nn',
  r: 'viseme_RR',
};
const VISEMES = ['viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk', 'viseme_CH', 'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U'];

function CarterRig({ expression = 'smile' }) {
  const { scene } = useGLTF(GLB_URL);
  // Clone the model per mount: useGLTF caches ONE scene object, and a
  // THREE object can only be parented into ONE canvas at a time. Without
  // cloning, mounting Carter in two canvases on one page (e.g. a close-up
  // panel plus the interview room) lets the later mount STEAL the scene
  // and leaves the earlier canvas completely blank — that is exactly what
  // happened in the rejected screenshots. SkeletonUtils.clone keeps the
  // skinned meshes bound to their (cloned) skeletons, so lip-sync,
  // blinking and head motion keep working on every copy.
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const sig = useSpeakingSignal();
  const exprRef = useRef(expression);
  useEffect(() => { exprRef.current = expression; }, [expression]);

  // The skinned mesh (carries the morph targets) and the Head bone.
  const meshRef = useRef(null);
  const headRef = useRef(null);
  const dictRef = useRef(null);
  // The converted Rocketbox skeleton carries a LARGE rest rotation on
  // the Head bone (its local axes are rotated ~90 deg). The animation
  // below must ADD its small angles to that rest rotation — overwriting
  // rotation with the small angles (as the old code did) wipes the rest
  // pose and pitches her head back to face the ceiling.
  const headBase = useRef(null);
  const smooth = useRef({ headX: 0, headY: 0, headZ: 0, jaw: 0, smile: 0, brow: 0, blink: 0 });
  const gestureSmooth = useRef(0);
  const spineLean = useRef(0);
  const blink = useRef({ next: 2, start: -1 });

  const armRef = useRef({}); // gesture bones, additive like the head
  const armBase = useRef({});
  useEffect(() => {
    let mesh = null;
    let head = null;
    const want = ['RightArm', 'LeftArm', 'RightForeArm', 'LeftForeArm', 'Spine1', 'Spine2'];
    clone.traverse((o) => {
      if (!mesh && o.isSkinnedMesh && o.morphTargetDictionary && o.morphTargetDictionary.jawOpen !== undefined) mesh = o;
      if (!head && o.isBone && o.name === 'Head') head = o;
      if (o.isBone && want.includes(o.name) && !armRef.current[o.name]) {
        armRef.current[o.name] = o;
        armBase.current[o.name] = o.rotation.clone();
      }
    });
    meshRef.current = mesh;
    headRef.current = head;
    dictRef.current = mesh ? mesh.morphTargetDictionary : null;
    // Captured here — before any animation frame runs — so the base
    // rotation below is the pristine rest pose, never an overwritten one.
    if (head) headBase.current = head.rotation.clone();
    // Keep the lower body out of the way: the desk hides it, and the
    // model is lowered in the room so she reads as seated.
  }, [clone]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const dict = dictRef.current;
    if (!mesh || !dict || !mesh.morphTargetInfluences) return;
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const expr = exprRef.current;
    const speaking = sig.current.speaking;
    const dt = Math.min(delta || 0.016, 0.05);
    const s = smooth.current;
    const inf = mesh.morphTargetInfluences;

    // --- lip-sync: current letter -> viseme, jaw opens with it.
    const jawTarget = speaking ? mouthTargetFor(sig, now) : 0.04;
    s.jaw = THREE.MathUtils.damp(s.jaw, jawTarget, 12, dt);
    const letter = speaking ? spokenLetterFor(sig, now) : ' ';
    const activeViseme = VISEME_FOR_LETTER[letter] || 'viseme_sil';
    for (const v of VISEMES) {
      const target = speaking ? (v === activeViseme ? Math.max(0.25, s.jaw) : 0) : 0;
      inf[dict[v]] = THREE.MathUtils.damp(inf[dict[v]] || 0, target, 14, dt);
    }
    inf[dict.jawOpen] = s.jaw * 0.85;
    inf[dict.mouthClose] = speaking ? 0 : 0.15;

    // --- blinking: ~every 2-5s, ~180ms.
    const b = blink.current;
    if (b.start < 0 && now / 1000 > b.next) b.start = now / 1000;
    let blinkTarget = 0;
    if (b.start >= 0) {
      const p = (now / 1000 - b.start) / 0.18;
      if (p >= 1) { b.start = -1; b.next = now / 1000 + 2 + Math.random() * 3; }
      else blinkTarget = Math.sin(Math.PI * Math.min(p, 1));
    }
    s.blink = THREE.MathUtils.damp(s.blink, blinkTarget, 20, dt);
    inf[dict.eyeBlinkLeft] = s.blink;
    inf[dict.eyeBlinkRight] = s.blink;

    // --- expressions: smile, concerned brow, thoughtful look.
    const smileTarget = expr === 'wrong' || expr === 'thinking' ? 0 : expr === 'correct' || expr === 'celebrate' ? 0.7 : expr === 'greeting' ? 0.6 : 0.35;
    const browTarget = expr === 'wrong' || expr === 'thinking' ? 0.65 : 0;
    s.smile = THREE.MathUtils.damp(s.smile, smileTarget, 5, dt);
    s.brow = THREE.MathUtils.damp(s.brow, browTarget, 5, dt);
    inf[dict.mouthSmileLeft] = s.smile;
    inf[dict.mouthSmileRight] = s.smile;
    inf[dict.browInnerUp] = s.brow;
    inf[dict.mouthFrownLeft] = expr === 'wrong' ? 0.3 : 0;
    inf[dict.mouthFrownRight] = expr === 'wrong' ? 0.3 : 0;

    // --- head bone: gentle look-around + nod on correct/celebrate,
    // soft nods while listening, tilt on wrong/thinking. Damped and
    // kept small — a calm, professional gaze, not a restless scan.
    // The small angles are ADDED to the captured rest rotation (see
    // headBase above); writing them raw would pitch her head back.
    if (headRef.current) {
      const nod = (expr === 'correct' || expr === 'celebrate') ? Math.max(0, Math.sin(t * 2.4)) * 0.14 : 0;
      const listenNod = expr === 'listening' ? Math.pow(Math.max(0, Math.sin(t * 1.6)), 3) * 0.08 : 0;
      s.headX = THREE.MathUtils.damp(s.headX, Math.sin(t * 0.6) * 0.03 + nod + listenNod, 4, dt);
      s.headY = THREE.MathUtils.damp(s.headY, Math.sin(t * 0.45) * 0.09 + (speaking ? Math.sin(t * 1.2) * 0.04 : 0), 4, dt);
      s.headZ = THREE.MathUtils.damp(s.headZ, (expr === 'wrong' || expr === 'thinking') ? 0.09 : Math.sin(t * 0.3) * 0.02, 4, dt);
      const b = headBase.current;
      if (b) headRef.current.rotation.set(b.x + s.headX, b.y + s.headY, b.z + s.headZ);
      else headRef.current.rotation.set(s.headX, s.headY, s.headZ);
    }

    // --- subtle breathing: the whole figure rises and falls almost
    // imperceptibly, so she reads as alive, not frozen. The 1.02
    // base scale of the model is preserved.
    clone.scale.y = 1.02 * (1 + Math.sin(t * 1.2) * 0.006);

    // --- natural gestures: while she speaks, her right forearm lifts
    // and waves gently (the calm "explaining" gesture interviewers
    // make); while she listens, she leans slightly toward the
    // candidate. Small angles ADDED to the captured rest rotations —
    // overwriting them would snap the pose (same lesson as the head).
    const arms = armRef.current;
    const bases = armBase.current;
    const g = speaking ? 1 : 0;
    gestureSmooth.current = THREE.MathUtils.damp(gestureSmooth.current, g, 3, dt);
    const gs = gestureSmooth.current;
    if (arms.RightForeArm && bases.RightForeArm) {
      const b = bases.RightForeArm;
      arms.RightForeArm.rotation.set(
        b.x + gs * (-0.35 + Math.sin(t * 1.7) * 0.07),
        b.y + gs * Math.sin(t * 1.1) * 0.05,
        b.z + gs * (0.12 + Math.sin(t * 2.3) * 0.05),
      );
    }
    if (arms.LeftForeArm && bases.LeftForeArm) {
      const b = bases.LeftForeArm;
      arms.LeftForeArm.rotation.set(
        b.x + gs * (-0.2 + Math.sin(t * 1.4 + 1.3) * 0.05),
        b.y + gs * Math.sin(t * 0.9 + 0.6) * 0.04,
        b.z + gs * (-0.08 + Math.sin(t * 1.9 + 2.1) * 0.04),
      );
    }
    const spine = arms.Spine1 || arms.Spine2;
    const spineBase = bases.Spine1 || bases.Spine2;
    if (spine && spineBase) {
      const lean = expr === 'listening' ? 0.09 : expr === 'celebrate' ? -0.05 : 0;
      spineLean.current = THREE.MathUtils.damp(spineLean.current, lean, 3, dt);
      spine.rotation.set(spineBase.x + spineLean.current + Math.sin(t * 1.2) * 0.006, spineBase.y, spineBase.z);
    }
  });

  // Rocketbox adult ≈1.7 units tall. Lowered so the desk hides her
  // legs and she reads as seated behind it; rotated to face +Z.
  return <primitive object={clone} position={[0, -0.28, 0]} rotation={[0, 0, 0]} scale={1.02} />;
}

// If the GLB fails (bad network, no meshopt decoder, corrupt file),
// fall back to the procedural Carter — same expressions, same seat.
class CarterErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {}
  render() {
    if (this.state.failed) return <AvatarModel variant="carter" expression={this.props.expression} seated />;
    return this.props.children;
  }
}

export default function CarterGLB({ expression = 'smile' }) {
  return (
    <CarterErrorBoundary expression={expression}>
      <Suspense fallback={<AvatarModel variant="carter" expression={expression} seated />}>
        <CarterRig expression={expression} />
      </Suspense>
    </CarterErrorBoundary>
  );
}

// Preload on first paint so the room doesn't pop the model in late.
useGLTF.preload(GLB_URL);
