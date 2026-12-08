'use client';
// Reham as a REAL rigged 3D human — Microsoft Rocketbox
// "Female_Adult_15", MIT licensed (see public/models/LICENSE.md):
// a pretty American/English lady — long blonde hair (lightened from the
// source's light brown to match the user's reference photo), fair skin,
// light-blue blouse (recoloured from the source's slate blue to match
// the same photo), black skirt; clearly uncovered, distinct from
// Ms. Carter (blonde bob, glasses, burgundy blazer).
// Converted from FBX with Blender (react-ai-voice-avatar's
// convert-rocketbox.py) to a ~1.1 MB meshopt GLB with gltf-transform.
// The model carries 67 morph targets: 15 Oculus visemes
// (viseme_aa/E/I/O/U/PP/FF/TH/DD/kk/CH/SS/nn/RR/sil) plus the full
// ARKit set (jawOpen, eyeBlinkLeft/Right, mouthSmileLeft/Right,
// browInnerUp, ...). Lip-sync maps the spoken letters (same timing as
// the procedural avatar) onto those visemes; blinking, smiling and
// brow motion use the ARKit targets; nods/tilts move the Head bone.
//
// If the GLB fails to load or decode (e.g. no meshopt support), the
// error boundary below renders the procedural Reham from Mia3D.js
// instead — never a blank box. Her arms hang at her sides (the rig's
// rest pose); hand gestures are head/face based, as with Ms. Carter.
import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import { AvatarModel, mouthTargetFor, spokenLetterFor, useSpeakingSignal } from './Mia3D';

const GLB_URL = '/models/reham.glb';
// Served by the /api/model-reham route (next.config rewrites
// /models/reham.glb to it): the ~1.1 MB GLB is shipped as 15 static
// parts under /models/parts/ and reassembled server-side, because a
// single file cannot be uploaded through the available deploy tooling
// in one piece. If the model fails to load, the error boundary below
// renders the procedural Reham — never a blank box.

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

function RehamRig({ expression = 'smile' }) {
  const { scene } = useGLTF(GLB_URL);
  // Clone the model per mount: useGLTF caches ONE scene object, and a
  // THREE object can only be parented into ONE canvas at a time. Without
  // cloning, mounting Reham in two canvases on one page lets the later
  // mount STEAL the scene and leaves the earlier canvas completely
  // blank — the exact failure that got Ms. Carter's screenshots
  // rejected. SkeletonUtils.clone keeps the skinned meshes bound to
  // their (cloned) skeletons, so lip-sync, blinking and head motion
  // keep working on every copy.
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
  // rotation with the small angles wipes the rest pose and pitches her
  // head back to face the ceiling (same fix as CarterGLB.js).
  const headBase = useRef(null);
  const smooth = useRef({ headX: 0, headY: 0, headZ: 0, jaw: 0, smile: 0, brow: 0, blink: 0 });
  const blink = useRef({ next: 2, start: -1 });

  useEffect(() => {
    let mesh = null;
    let head = null;
    clone.traverse((o) => {
      if (!mesh && o.isSkinnedMesh && o.morphTargetDictionary && o.morphTargetDictionary.jawOpen !== undefined) mesh = o;
      if (!head && o.isBone && o.name === 'Head') head = o;
      // The Blender export leaves metallicFactor unset, and three.js
      // defaults metalness to 1.0 — skin and cloth then render as dark
      // metal with no environment map. The GLB itself now carries
      // metallicFactor 0, but force it here too so a stale cached file
      // can never come back dark.
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mt) => { if ('metalness' in mt) mt.metalness = 0; });
      }
    });
    meshRef.current = mesh;
    headRef.current = head;
    dictRef.current = mesh ? mesh.morphTargetDictionary : null;
    // Captured here — before any animation frame runs — so the base
    // rotation below is the pristine rest pose, never an overwritten one.
    if (head) headBase.current = head.rotation.clone();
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
    // imperceptibly, so she reads as alive, not frozen.
    clone.scale.y = 1 + Math.sin(t * 1.2) * 0.006;
  });

  // Rocketbox adult ≈1.7 units tall, origin at the feet, facing +Z.
  // Callers wrap this in a <group> for framing (bust close-up in the
  // standalone avatar, seated behind the table in the meeting room).
  return <primitive object={clone} position={[0, 0, 0]} rotation={[0, 0, 0]} scale={1} />;
}

// If the GLB fails (bad network, no meshopt decoder, corrupt file),
// fall back to the procedural Reham — same expressions, same seat.
class RehamErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {}
  render() {
    if (this.state.failed) return <AvatarModel variant="mia" expression={this.props.expression} seated={this.props.seated} />;
    return this.props.children;
  }
}

export default function RehamGLB({ expression = 'smile', seated = false }) {
  return (
    <RehamErrorBoundary expression={expression} seated={seated}>
      <Suspense fallback={<AvatarModel variant="mia" expression={expression} seated={seated} />}>
        <RehamRig expression={expression} />
      </Suspense>
    </RehamErrorBoundary>
  );
}

// Preload on first paint so the room doesn't pop the model in late.
useGLTF.preload(GLB_URL);
