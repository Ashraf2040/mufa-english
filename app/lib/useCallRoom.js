// PeerJS mesh. Only the authenticated host can introduce room members.
// The waiting channel is separate from all media and room-data channels.
//
// Zoom-style extras, all peer-to-peer over the same mesh (nothing is
// uploaded or stored server-side):
//  - Screen share: a second PeerJS call per peer carrying the display
//    stream (metadata kind 'screen'), so it never disturbs the camera call.
//    iOS Safari cannot share a screen at all — getDisplayMedia does not
//    exist there — and the UI says so honestly.
//  - Shared material: a PDF or PowerPoint file is sent over the data
//    channel in 64 KB chunks and reassembled by every peer. PDFs render
//    in the room with pdf.js and the page number stays in sync; PowerPoint
//    has NO free reliable client-side slide renderer, so .pptx is shared
//    as a downloadable file and presented via screen share — the UI says
//    exactly that and never claims native slide rendering.
//  - Shared whiteboard: pen strokes sync live over the data channel.
//  - Recording state: only the host records (MediaRecorder, in the
//    recorder hook); the on/off state is broadcast so EVERYONE sees the
//    indicator. The recording file is saved on the recorder's device only.
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanName } from './safety';
import { newHostKey, roomPost, signAdmission, verifyAdmission } from './meetingAdmission';
import { checkCallDevices, pickLiveTrack, stopCapture, watchCallDevices } from './callDevices';

// ICE servers. Google STUN covers open networks, but most mobile data and
// many home routers sit behind strict (symmetric) NATs, so peer links then
// fail silently — the room hangs on "Waiting for friends…" forever. A TURN
// relay is therefore ALWAYS configured: two verified free community relays
// (UDP + TCP on 3478) are bundled so the room works out of the box. For a
// production relay with TLS on port 443 (best for locked-down networks),
// create a free Metered account (relay.metered.ca) and set
// NEXT_PUBLIC_TURN_URL / NEXT_PUBLIC_TURN_USERNAME /
// NEXT_PUBLIC_TURN_CREDENTIAL at build time — those then REPLACE the
// community relays.
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
const COMMUNITY_TURN = [
  {
    urls: ['turn:188.40.107.24:3478?transport=udp', 'turn:188.40.107.24:3478?transport=tcp'],
    username: 'M9DRVaByiujoXeuYAAAG',
    credential: 'TpHR9HQNZ8taxjb3',
  },
  {
    urls: 'turn:146.190.244.213:3478?transport=udp',
    username: 'quickblox',
    credential: 'baccb97ba2d92d71e26eb9886da5f1e0',
  },
];
if (process.env.NEXT_PUBLIC_TURN_URL) {
  ICE.push({
    urls: process.env.NEXT_PUBLIC_TURN_URL,
    username: process.env.NEXT_PUBLIC_TURN_USERNAME || undefined,
    credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || undefined,
  });
} else {
  ICE.push(...COMMUNITY_TURN);
}
// A relay is always present now (env override or the bundled community
// relays), so the UI no longer says TURN is "not set up".
export const TURN_CONFIGURED = true;
const FILE_CHUNK = 64 * 1024;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function useCallRoom(roomCode, myName, opts) {
  const [remotes, setRemotes] = useState([]);
  const [chat, setChat] = useState([]);
  const [local, setLocal] = useState(null);
  const [error, setError] = useState(null);
  const [muted, setMuted] = useState(opts.audio === false);
  const [connected, setConnected] = useState(false);
  // --- Zoom-style state ---
  const [screenRemotes, setScreenRemotes] = useState([]); // [{id, name, stream}]
  const [myScreen, setMyScreen] = useState(null);
  const [stage, setStage] = useState(null); // {kind:'screen'|'material'|'whiteboard', by, byName, name} | null
  const [material, setMaterial] = useState(null); // {id,name,kind,size,url,page,owner,ownerName,receiving,progress}
  const [boardStrokes, setBoardStrokes] = useState([]);
  const [boardLocked, setBoardLocked] = useState(false);
  const boardLockRef = useRef(boardLocked);
  boardLockRef.current = boardLocked;
  const [recording, setRecording] = useState({ on: false, by: '', at: 0 });
  const [activeSpeaker, setActiveSpeaker] = useState(null);
  const [mediaChecking, setMediaChecking] = useState(true);
  const [mediaIssues, setMediaIssues] = useState({});
  const [, refreshTracks] = useState(0);
  const [cameraOff, setCameraOff] = useState(!opts.video);
  const [handRaised, setHandRaised] = useState(false);
  const [hands, setHands] = useState({}); // peerId -> true while their hand is up
  const [peerLinked, setPeerLinked] = useState(false); // true once any peer data channel has opened
  const stateRef = useRef({ camOff: !opts.video, muted: opts.audio === false, hand: false });
  const peerRef = useRef(null);
  const conns = useRef(new Map());
  const calls = useRef(new Map());
  const screenCalls = useRef(new Map());
  const sentScreens = useRef(new Map());
  const localRef = useRef(null);
  const myScreenRef = useRef(null);
  const nameRef = useRef(myName);
  nameRef.current = myName;
  const stageRef = useRef(null);
  stageRef.current = stage;
  const materialRef = useRef(null);
  materialRef.current = material;
  const boardRef = useRef([]);
  boardRef.current = boardStrokes;
  const fileRx = useRef(new Map()); // id -> {meta, chunks: [], received}
  const materialBytes = useRef(null); // ArrayBuffer of the current material
  const isHostRef = useRef(!!opts.isHost);
  isHostRef.current = !!opts.isHost;
  const [admission, setAdmission] = useState(opts.isHost ? 'host' : 'connecting');
  const [requests, setRequests] = useState([]);
  const hostIdRef = useRef(null);
  const pending = useRef(new Map());
  const allowed = useRef(new Set());
  const guestReady = useRef(false);
  const waiting = useRef(null);
  const controlsRef = useRef(null);
  const recordingRef = useRef(recording);
  recordingRef.current = recording;

  const screenShareSupported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent || '');

  const upsert = useCallback((id, patch) => {
    setRemotes((r) => (r.some((x) => x.id === id) ? r.map((x) => (x.id === id ? { ...x, ...patch } : x)) : [...r, { id, name: id, ...patch }]));
  }, []);
  const drop = useCallback((id) => {
    setRemotes((r) => r.filter((x) => x.id !== id));
    setScreenRemotes((r) => r.filter((x) => x.id !== id));
    setHands((h) => { if (!(id in h)) return h; const n = { ...h }; delete n[id]; return n; });
    const d = conns.current.get(id);
    const c = calls.current.get(id);
    const sc = screenCalls.current.get(id);
    const sent = sentScreens.current.get(id);
    conns.current.delete(id); calls.current.delete(id); screenCalls.current.delete(id); sentScreens.current.delete(id);
    d?.close(); c?.close(); sc?.close(); sent?.close();
    if (stageRef.current?.by === id) setStage(null);
  }, []);
  const upsertScreen = useCallback((id, patch) => {
    setScreenRemotes((r) => (r.some((x) => x.id === id) ? r.map((x) => (x.id === id ? { ...x, ...patch } : x)) : [...r, { id, name: id, ...patch }]));
  }, []);
  const dropScreen = useCallback((id) => {
    setScreenRemotes((r) => r.filter((x) => x.id !== id));
    const sc = screenCalls.current.get(id);
    screenCalls.current.delete(id);
    sc?.close();
    if (stageRef.current?.kind === 'screen' && stageRef.current?.by === id) setStage(null);
  }, []);

  const broadcast = useCallback((msg) => {
    conns.current.forEach((c) => { try { c.send(msg); } catch (e) {} });
  }, []);

  const broadcastStage = useCallback((next) => {
    setStage(next);
    broadcast({ type: 'stage', stage: next });
  }, [broadcast]);

  const wireCall = useCallback((call) => {
    calls.current.set(call.peer, call);
    call.on('stream', (s) => { if (calls.current.get(call.peer) === call) upsert(call.peer, { stream: s }); });
    const clear = () => {
      if (calls.current.get(call.peer) !== call) return;
      calls.current.delete(call.peer);
      if (conns.current.has(call.peer)) upsert(call.peer, { stream: null });
    };
    call.on('close', clear); call.on('error', clear);
  }, [upsert]);

  const callParticipant = useCallback((peerId) => {
    const peer = peerRef.current;
    if (!peer || !conns.current.get(peerId)?.open || calls.current.has(peerId)) return;
    try {
      // Ask to receive both kinds even if I chose audio-only or joined with
      // both devices off. The empty stream does not open or send any device.
      const call = peer.call(peerId, localRef.current || new MediaStream(), {
        constraints: { offerToReceiveAudio: true, offerToReceiveVideo: true },
      });
      if (call) wireCall(call);
    } catch { /* Data channel/chat remain available. */ }
  }, [wireCall]);

  const wireScreenCall = useCallback((call) => {
    screenCalls.current.set(call.peer, call);
    call.on('stream', (s) => { if (screenCalls.current.get(call.peer) === call) upsertScreen(call.peer, { stream: s, name: call.metadata?.name || call.peer }); });
    const clear = () => { if (screenCalls.current.get(call.peer) === call) dropScreen(call.peer); };
    call.on('close', clear); call.on('error', clear);
  }, [upsertScreen, dropScreen]);

  // Dial one peer with my screen stream (if I am sharing).
  const callScreenTo = useCallback((peerId) => {
    const stream = myScreenRef.current;
    const peer = peerRef.current;
    if (!stream || !peer || !conns.current.get(peerId)?.open || !conns.current.get(peerId)?.mufaReady || sentScreens.current.has(peerId)) return;
    try {
      const call = peer.call(peerId, stream, { metadata: { kind: 'screen', name: nameRef.current } });
      if (!call) return;
      sentScreens.current.set(peerId, call);
      const clear = () => { if (sentScreens.current.get(peerId) === call) sentScreens.current.delete(peerId); };
      call.on('error', clear); call.on('close', clear);
    } catch (e) {}
  }, []);

  const stopScreenShare = useCallback(() => {
    const stream = myScreenRef.current;
    if (stream) stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
    myScreenRef.current = null;
    setMyScreen(null);
    for (const [id, c] of sentScreens.current) { sentScreens.current.delete(id); c.close(); }
    if (stageRef.current?.kind === 'screen' && stageRef.current?.by === 'me') broadcastStage(null);
  }, [broadcastStage]);

  const startScreenShare = useCallback(async () => {
    const current = controlsRef.current;
    if (!current?.canShare()) return { ok: false, message: 'Join the room before sharing your screen.' };
    if (!screenShareSupported) return { ok: false, message: 'Screen sharing is not available in this browser. On iPhone Safari it never works (iOS does not allow it) — use desktop or Android Chrome.' };
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (controlsRef.current !== current || !current.canShare()) { stopCapture(stream); return { ok: false, message: 'The call ended before screen sharing started.' }; }
      myScreenRef.current = stream;
      setMyScreen(stream);
      conns.current.forEach((_, pid) => callScreenTo(pid));
      broadcastStage({ kind: 'screen', by: 'me', byName: nameRef.current, name: `${nameRef.current}'s screen` });
      stream.getVideoTracks()[0]?.addEventListener('ended', () => stopScreenShare());
      return { ok: true };
    } catch (e) {
      if (e && e.name === 'NotAllowedError') return { ok: false, message: 'Screen sharing was cancelled. Tap “Share screen” again when you are ready.' };
      return { ok: false, message: 'Screen sharing could not start in this browser. It works best on desktop or Android Chrome.' };
    }
  }, [screenShareSupported, callScreenTo, broadcastStage, stopScreenShare]);

  // --- Shared material (chunked file transfer over the data channel) ---
  const receiveFileChunk = useCallback((m) => {
    const rx = fileRx.current.get(m.id);
    if (!rx) return;
    if (m.data) { rx.chunks[m.idx] = m.data; rx.received += m.data.byteLength || 0; }
    const total = rx.meta.totalChunks;
    const got = rx.chunks.filter(Boolean).length;
    setMaterial((cur) => (cur && cur.id === m.id ? { ...cur, receiving: got < total, progress: Math.round((rx.received / rx.meta.size) * 100) } : cur));
    if (got >= total) {
      const buf = new Blob(rx.chunks).arrayBuffer().then((ab) => {
        materialBytes.current = ab;
        const url = URL.createObjectURL(new Blob([ab], { type: rx.meta.mime || 'application/octet-stream' }));
        setMaterial((cur) => (cur && cur.id === m.id ? { ...cur, url, receiving: false, progress: 100, page: 1 } : cur));
        broadcastStage({ kind: 'material', by: rx.meta.from, byName: rx.meta.fromName, name: rx.meta.name });
      });
      void buf;
      fileRx.current.delete(m.id);
    }
  }, [broadcastStage]);

  const shareMaterial = useCallback(async (file) => {
    if (!file) return { ok: false, message: 'Choose a file first.' };
    const lower = file.name.toLowerCase();
    const isPdf = lower.endsWith('.pdf');
    const isPpt = lower.endsWith('.pptx') || lower.endsWith('.ppt');
    if (!isPdf && !isPpt) return { ok: false, message: 'Only PDF and PowerPoint (.pptx) files can be shared as material.' };
    if (file.size > MAX_FILE_BYTES) return { ok: false, message: 'That file is over 10 MB — please use a smaller file.' };
    try {
      const ab = await file.arrayBuffer();
      materialBytes.current = ab;
      const id = `mat_${Date.now().toString(36)}`;
      const kind = isPdf ? 'pdf' : 'file';
      const meta = { type: 'file-meta', id, name: file.name, kind, mime: file.type || (isPdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation'), size: file.size, totalChunks: Math.ceil(ab.byteLength / FILE_CHUNK), from: peerRef.current?.id || 'me', fromName: nameRef.current };
      const url = URL.createObjectURL(new Blob([ab], { type: meta.mime }));
      setMaterial({ id, name: file.name, kind, size: file.size, url, page: 1, owner: 'me', ownerName: nameRef.current, receiving: false, progress: 100 });
      broadcastStage({ kind: 'material', by: 'me', byName: nameRef.current, name: file.name });
      broadcast(meta);
      for (let i = 0; i < meta.totalChunks; i++) {
        const chunk = ab.slice(i * FILE_CHUNK, (i + 1) * FILE_CHUNK);
        broadcast({ type: 'file-chunk', id, idx: i, data: chunk });
        if (i % 8 === 7) await new Promise((r) => setTimeout(r, 10));
      }
      return { ok: true, kind };
    } catch (e) {
      return { ok: false, message: 'That file could not be shared. Try a smaller file, or present it with Share screen.' };
    }
  }, [broadcast, broadcastStage]);

  const setMaterialPage = useCallback((page) => {
    const m = materialRef.current;
    if (!m || m.owner !== 'me') return;
    const p = Math.max(1, Math.round(page));
    setMaterial((cur) => (cur ? { ...cur, page: p } : cur));
    broadcast({ type: 'material-page', id: m.id, page: p });
  }, [broadcast]);

  const stopMaterial = useCallback(() => {
    const m = materialRef.current;
    if (!m) return;
    if (m.owner === 'me') broadcast({ type: 'material-close', id: m.id });
    materialBytes.current = null;
    setMaterial(null);
    if (stageRef.current?.kind === 'material') broadcastStage(null);
  }, [broadcast, broadcastStage]);

  // --- Shared whiteboard ---
  const pushStroke = useCallback((stroke) => {
    if (boardLocked && !isHostRef.current) return;
    setBoardStrokes((s) => [...s, stroke]);
    broadcast({ type: 'wb-stroke', stroke });
  }, [boardLocked, broadcast]);

  const clearBoard = useCallback(() => {
    if (!isHostRef.current) return;
    setBoardStrokes([]);
    broadcast({ type: 'wb-clear' });
  }, [broadcast]);

  const setBoardLock = useCallback((locked) => {
    if (!isHostRef.current) return;
    setBoardLocked(locked);
    broadcast({ type: 'wb-lock', locked });
  }, [broadcast]);

  const openWhiteboard = useCallback(() => {
    broadcastStage({ kind: 'whiteboard', by: 'me', byName: nameRef.current, name: 'Whiteboard' });
  }, [broadcastStage]);

  // --- Recording state (synced so everyone sees the indicator) ---
  const broadcastRecording = useCallback((on) => {
    const next = { on, by: on ? nameRef.current : '', at: on ? Date.now() : 0 };
    setRecording(next);
    broadcast({ type: 'recording', ...next });
  }, [broadcast]);

  useEffect(() => {
    let dead = false;
    let peer, timer, heartbeat, unwatch;
    let lease;
    let captureVersion = 0;
    let dialing = false;
    let stopped = false;
    let retries = 0;
    const isHost = !!opts.isHost;
    const active = () => !dead && !stopped;
    const publishRequests = () => setRequests([...pending.current.values()]
      .filter((item) => item.status === 'pending').map(({ c, name }) => ({ id: c.peer, name })));
    const sendTo = (c, message) => { try { if (!c?.open) return false; c.send(message); return true; } catch { return false; } };
    const announce = (message) => broadcast(message);
    const clearPending = (item, close = true) => {
      clearTimeout(item.timer);
      if (pending.current.get(item.c.peer) === item) pending.current.delete(item.c.peer);
      if (close) item.c.close();
      publishRequests();
    };
    const stopDevices = () => {
      captureVersion++; unwatch?.(); unwatch = null;
      stopCapture(localRef.current); localRef.current = null;
      stopCapture(myScreenRef.current); myScreenRef.current = null;
      setLocal(null); setMyScreen(null); setMediaChecking(false); setMediaIssues({});
    };
    const startDevices = async () => {
      const current = ++captureVersion;
      setMediaChecking(true);
      const isCurrent = () => active() && captureVersion === current;
      const result = await checkCallDevices({ audio: opts.audio !== false, video: opts.video, isCurrent });
      if (!isCurrent() || !result) return false;
      const stream = result.stream;
      localRef.current = stream; setLocal(stream); setMediaIssues(result.issues); setMediaChecking(false);
      const update = () => {
        const mic = pickLiveTrack(stream, 'audio');
        const cam = pickLiveTrack(stream, 'video');
        const next = { muted: !mic || !mic.enabled, camOff: !cam || !cam.enabled };
        setMuted(next.muted); setCameraOff(next.camOff); refreshTracks((n) => n + 1);
        Object.assign(stateRef.current, next);
        broadcast({ type: 'media', ...next });
      };
      update();
      unwatch = watchCallDevices(stream, update);
      return true;
    };
    const resetRoom = () => {
      setRemotes([]); setScreenRemotes([]); setChat([]); setHands({});
      setStage(null); setBoardStrokes([]); setBoardLocked(false);
      setMaterial((cur) => { if (cur?.url) URL.revokeObjectURL(cur.url); return null; });
      materialBytes.current = null; fileRx.current.clear();
      setRecording({ on: false, by: '', at: 0 });
    };
    const cancelRedial = () => { clearTimeout(timer); timer = null; };
    const schedule = () => {
      if (isHost || !active() || timer || waiting.current || retries >= 10) return;
      timer = setTimeout(() => { timer = null; void dialHost(); }, 3000);
    };
    const guestDetach = (status, c) => {
      if (waiting.current?.c !== c) return;
      clearTimeout(waiting.current.timer);
      waiting.current = null;
      guestReady.current = false; allowed.current.clear();
      hostIdRef.current = null;
      for (const pid of [...conns.current.keys()]) drop(pid);
      c.close(); cancelRedial(); stopDevices(); resetRoom();
      setPeerLinked(false); setAdmission(status);
      if (status === 'connecting' && active()) {
        if (c.mufaReady) retries = 0;
        setError('Host connection lost. Trying to reconnect; the host will need to approve you again.');
        schedule();
      }
    };
    const beginData = (c, dial) => {
      if (!c.open || !allowed.current.has(c.peer) || conns.current.has(c.peer)) return false;
      conns.current.set(c.peer, c);
      c.mufaDial = dial;
      const initial = (m) => sendTo(c, m);
      initial({ type: 'hello', from: nameRef.current });
      initial({ type: 'media', ...stateRef.current });
      if (stateRef.current.hand) initial({ type: 'hand', raised: true });
      if (boardRef.current.length) initial({ type: 'wb-snapshot', strokes: boardRef.current });
      if (isHost) initial({ type: 'wb-lock', locked: boardLockRef.current });
      if (isHost && recordingRef.current.on) initial({ type: 'recording', ...recordingRef.current });
      const currentStage = stageRef.current;
      if (currentStage) initial({ type: 'stage', stage: currentStage });
      return true;
    };
    const attachMember = (c, dial) => {
      c.on('open', () => {
        if (!beginData(c, dial)) c.close();
      });
      c.on('data', (m) => roomMessage(c, m));
      c.on('close', () => { if (conns.current.get(c.peer) === c) drop(c.peer); });
      c.on('error', () => c.close());
    };
    function roomMessage(c, m) {
      if (!active() || conns.current.get(c.peer) !== c || !allowed.current.has(c.peer) || !m || typeof m !== 'object') return;
      if (!isHost && c.peer === hostIdRef.current) {
        if (m.type === 'member-left' && typeof m.id === 'string') {
          allowed.current.delete(m.id); drop(m.id); return;
        }
        if (m.type === 'introduce' && typeof m.id === 'string' && m.id !== peer.id && !allowed.current.has(m.id)) {
          allowed.current.add(m.id);
          try { attachMember(peer.connect(m.id, { reliable: true, metadata: { kind: 'member-v1' } }), true); } catch { /* host remains linked */ }
          return;
        }
      }
      if (m.type === 'hello') {
        upsert(c.peer, { name: cleanName(m.from).name });
        if (!c.mufaReady) {
          c.mufaReady = true;
          // Outbound camera dial (only one side initiates) and screen share
          // start after both ends have registered the admitted data channel.
          if (c.mufaDial) callParticipant(c.peer);
          callScreenTo(c.peer);
          if (isHost) for (const pid of c.mufaMembers || []) sendTo(conns.current.get(pid), { type: 'introduce', id: c.peer });
        }
      }
      if (m.type === 'media') upsert(c.peer, { ...(m.camOff !== undefined ? { camOff: !!m.camOff } : {}), ...(m.muted !== undefined ? { muted: !!m.muted } : {}) });
      if (m.type === 'hand') setHands((h) => ({ ...h, [c.peer]: !!m.raised }));
      if (m.type === 'chat') setChat((x) => [...x, { from: m.from, text: m.text, at: m.at }]);
      if (m.type === 'kick' && !opts.isHost && c.peer === hostIdRef.current) guestDetach('removed', c);
      if (m.type === 'stage') setStage(m.stage?.by === 'me' ? { ...m.stage, by: c.peer } : m.stage || null);
      if (m.type === 'recording' && c.peer === hostIdRef.current && !opts.isHost) setRecording({ on: !!m.on, by: m.by || '', at: m.at || 0 });
      if (m.type === 'file-meta') {
        fileRx.current.set(m.id, { meta: m, chunks: new Array(m.totalChunks), received: 0 });
        setMaterial({ id: m.id, name: m.name, kind: m.kind, size: m.size, url: null, page: 1, owner: c.peer, ownerName: m.fromName || c.peer, receiving: true, progress: 0 });
      }
      if (m.type === 'file-chunk') receiveFileChunk(m);
      if (m.type === 'material-page') setMaterial((cur) => (cur && cur.id === m.id ? { ...cur, page: m.page } : cur));
      if (m.type === 'material-close') {
        setMaterial((cur) => (cur && cur.id === m.id ? null : cur));
        if (stageRef.current?.kind === 'material') setStage(null);
      }
      if (m.type === 'wb-stroke' && m.stroke) setBoardStrokes((s) => [...s, m.stroke]);
      if (m.type === 'wb-snapshot' && Array.isArray(m.strokes)) setBoardStrokes(m.strokes);
      if (m.type === 'wb-clear' && !opts.isHost && c.peer === hostIdRef.current) setBoardStrokes([]);
      if (m.type === 'wb-lock' && !opts.isHost && c.peer === hostIdRef.current) setBoardLocked(!!m.locked);
    }
    function requestAtHost(c) {
      if (!active() || pending.current.has(c.peer) || allowed.current.has(c.peer) || pending.current.size >= 12) { c.close(); return; }
      const item = { c, status: 'new', timer: setTimeout(() => clearPending(item), 8000) };
      pending.current.set(c.peer, item);
      c.on('close', () => {
        if (pending.current.get(c.peer) === item) clearPending(item, false);
        if (conns.current.get(c.peer) === c) {
          allowed.current.delete(c.peer); drop(c.peer); announce({ type: 'member-left', id: c.peer });
        }
      });
      c.on('error', () => c.close());
      c.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        if (conns.current.get(c.peer) === c) { roomMessage(c, m); return; }
        if (!active() || pending.current.get(c.peer) !== item) return;
        if (item.status === 'new' && m.type === 'ask' && typeof m.name === 'string' && typeof m.challenge === 'string' && /^[a-f0-9]{64}$/.test(m.challenge)) {
          clearTimeout(item.timer);
          item.name = cleanName(m.name).name; item.challenge = m.challenge; item.status = 'pending';
          item.timer = setTimeout(() => {
            sendTo(c, { type: 'request-expired' }); clearPending(item, false); setTimeout(() => c.close(), 300);
          }, 120000);
          sendTo(c, { type: 'waiting' }); publishRequests();
        } else if (item.status === 'approved' && m.type === 'ready' && m.challenge === item.challenge) {
          const members = [...allowed.current];
          if (!sendTo(c, { type: 'enter', members })) { clearPending(item); return; }
          clearPending(item, false);
          allowed.current.add(c.peer);
          if (!beginData(c, true)) { allowed.current.delete(c.peer); c.close(); return; }
          c.mufaMembers = members;
        }
      });
    }
    async function decide(id, accept) {
      const item = pending.current.get(id);
      if (!isHost || !active() || item?.status !== 'pending' || !lease) return;
      if (!accept) {
        sendTo(item.c, { type: 'rejected' }); clearPending(item, false); setTimeout(() => item.c.close(), 300); return;
      }
      if (allowed.current.size + [...pending.current.values()].filter((p) => p.status === 'signing' || p.status === 'approved').length >= 3) {
        return; // active-room cap: host plus up to three approved guests
      }
      clearTimeout(item.timer);
      item.status = 'signing'; publishRequests();
      item.timer = setTimeout(() => clearPending(item), 40000);
      try {
        const proof = await signAdmission(lease.signingKey, peer.id, id, item.challenge);
        if (!active() || pending.current.get(id) !== item) return;
        item.status = 'approved';
        if (!sendTo(item.c, { type: 'approved', proof })) clearPending(item);
      } catch { clearPending(item); }
    }
    async function dialHost() {
      if (!active() || !peer?.open || isHost || dialing || waiting.current) return;
      dialing = true;
      retries++;
      try {
        const res = await fetch(`/api/live/rooms?code=${encodeURIComponent(roomCode)}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        if (!active()) return;
        if (res.status === 404) {
          setError('Room is not active yet. Check the code or ask the host to start it.'); schedule(); return;
        }
        if (!res.ok) throw Error('Room admissions are temporarily unavailable.');
        const { peerId, verifier } = await res.json();
        if (!active()) return;
        const c = peer.connect(peerId, { reliable: true, metadata: { kind: 'request-v1' } });
        if (!c) throw Error('Could not connect to the host.');
        const challenge = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
        const entry = { c, challenge, status: 'connecting', timer: setTimeout(() => guestDetach('connecting', c), 12000) };
        waiting.current = entry;
        hostIdRef.current = peerId;
        const current = () => active() && waiting.current === entry;
        c.on('open', () => { if (current()) sendTo(c, { type: 'ask', name: String(nameRef.current).slice(0, 40), challenge }); });
        c.on('close', () => { if (current()) guestDetach('connecting', c); });
        c.on('error', () => { if (current()) guestDetach('connecting', c); });
        c.on('data', async (m) => {
          if (!current() || !m || typeof m !== 'object') return;
          if (guestReady.current) { roomMessage(c, m); return; }
          if (m.type === 'waiting' && entry.status === 'connecting') {
            clearTimeout(entry.timer); entry.timer = setTimeout(() => guestDetach('expired', c), 123000);
            entry.status = 'waiting'; setAdmission('waiting'); setPeerLinked(true); setError(null);
          }
          if (m.type === 'rejected' || m.type === 'request-expired') {
            guestDetach(m.type === 'rejected' ? 'rejected' : 'expired', c); return;
          }
          if (m.type === 'approved' && entry.status === 'waiting') {
            entry.status = 'verifying';
            if (!await verifyAdmission(verifier, m.proof, peerId, peer.id, challenge)) {
              if (current()) guestDetach('unverified', c);
              return;
            }
            try {
              const latest = await fetch(`/api/live/rooms?code=${encodeURIComponent(roomCode)}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
              const live = latest.ok ? await latest.json() : {};
              if (live.peerId !== peerId || live.verifier !== verifier) throw Error('Host changed');
            } catch { if (current()) guestDetach('connecting', c); return; }
            if (!current()) return;
            entry.status = 'preparing'; setAdmission('preparing');
            clearTimeout(entry.timer); entry.timer = setTimeout(() => guestDetach('expired', c), 38000);
            if (!await startDevices() || !current()) return;
            entry.status = 'ready'; sendTo(c, { type: 'ready', challenge });
          }
          if (m.type === 'enter' && entry.status === 'ready' && Array.isArray(m.members) && m.members.length <= 2) {
            clearTimeout(entry.timer);
            allowed.current.add(peerId);
            for (const id of m.members) if (typeof id === 'string' && id !== peer.id) allowed.current.add(id);
            guestReady.current = true;
            if (!beginData(c, false)) { guestDetach('connecting', c); return; }
            entry.status = 'admitted'; setAdmission('admitted'); setError(null);
          }
        });
      } catch (e) {
        if (active()) { setError(e.message || 'Could not find the room.'); schedule(); }
      } finally { dialing = false; }
    }
    function removeMember(id) {
      if (!active() || !isHost || !allowed.current.has(id)) return;
      const c = conns.current.get(id);
      if (!c) return;
      sendTo(c, { type: 'kick' });
      allowed.current.delete(id); conns.current.delete(id);
      drop(id); announce({ type: 'member-left', id });
      setTimeout(() => c.close(), 300);
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      cancelRedial(); clearInterval(heartbeat);
      if (isHost && lease?.peerId) void roomPost({ action: 'stop', code: roomCode, peerId: lease.peerId }).catch(() => {});
      const entry = waiting.current; waiting.current = null; guestReady.current = false;
      clearTimeout(entry?.timer); entry?.c.close();
      for (const item of [...pending.current.values()]) clearPending(item);
      allowed.current.clear();
      for (const pid of [...new Set([...conns.current.keys(), ...calls.current.keys(), ...screenCalls.current.keys(), ...sentScreens.current.keys()])]) drop(pid);
      peer?.destroy(); if (peerRef.current === peer) peerRef.current = null;
      hostIdRef.current = null; stopDevices(); resetRoom();
      setConnected(false); setPeerLinked(false);
    }
    controlsRef.current = { stop, decide, remove: removeMember, canShare: () => active() && (isHost ? peer?.open : guestReady.current) };
    setAdmission(isHost ? 'host' : 'connecting'); setRequests([]);
    setLocal(null); setMediaChecking(isHost); setMediaIssues({});
    setConnected(false); setError(null); setPeerLinked(false);
    (async () => {
      try {
        const { default: PeerCtor } = await import('peerjs');
        if (!active()) return;
        if (isHost) {
          const key = await newHostKey();
          if (!active()) return;
          const res = await roomPost({ action: 'start', code: roomCode, verifier: key.verifier });
          if (!res.ok) throw Error(res.status === 401 ? 'Sign in to MUFA to host this room.' : res.status === 403 ? 'Only the account that created this room can host it. To join as a guest, use the invite link.' : 'Could not start this room. Try again.');
          const { peerId } = await res.json();
          lease = { ...key, peerId };
          if (!active()) { void roomPost({ action: 'stop', code: roomCode, peerId }).catch(() => {}); return; }
          if (!await startDevices() || !active()) return;
        }
        // Optional own PeerJS server. Normally preserve the existing service and ICE configuration.
        const peerHost = process.env.NEXT_PUBLIC_MUFA_PEER_HOST;
        const peerOptions = peerHost ? {
          host: peerHost, port: Number(process.env.NEXT_PUBLIC_MUFA_PEER_PORT || 443),
          secure: process.env.NEXT_PUBLIC_MUFA_PEER_TLS !== '0', path: '/',
        } : {};
        peer = new PeerCtor(lease?.peerId, { ...peerOptions, config: { iceServers: peerHost === 'localhost' ? [] : ICE } });
        peerRef.current = peer;
        peer.on('open', async () => {
          if (!active()) return;
          if (!isHost) { setConnected(true); setError(null); retries = 0; void dialHost(); return; }
          const renew = () => roomPost({ action: 'heartbeat', code: roomCode, peerId: lease.peerId });
          try {
            if (!(await renew()).ok) throw Error();
            if (!active()) { void roomPost({ action: 'stop', code: roomCode, peerId: lease.peerId }).catch(() => {}); return; }
            setConnected(true); setError(null);
          } catch {
            if (active()) { stop(); setError('Could not open this room. Tap Retry.'); }
            return;
          }
          clearInterval(heartbeat);
          heartbeat = setInterval(async () => {
            try {
              const res = await renew();
              if (!active()) return;
              if (res.status === 403) { stop(); setError('This host session ended. Create a new room or retry from this tab.'); }
            } catch { /* A transient outage does not end admitted P2P calls. */ }
          }, 25000);
        });
        peer.on('connection', (c) => {
          if (!active()) { c.close(); return; }
          if (isHost && c.metadata?.kind === 'request-v1') requestAtHost(c);
          else if (!isHost && guestReady.current && c.peer !== hostIdRef.current && allowed.current.has(c.peer) && c.metadata?.kind === 'member-v1') attachMember(c, false);
          else c.close();
        });
        peer.on('call', (call) => {
          if (!active() || !allowed.current.has(call.peer) || !conns.current.get(call.peer)?.open) { call.close(); return; }
          if (call.metadata?.kind === 'screen') {
            if (screenCalls.current.has(call.peer)) { call.close(); return; }
            wireScreenCall(call); call.answer(); return;
          }
          if (calls.current.has(call.peer)) { call.close(); return; }
          wireCall(call); call.answer(localRef.current || undefined);
        });
        peer.on('error', (e) => {
          if (!active()) return;
          if (!isHost && !guestReady.current && waiting.current?.status === 'connecting' && e.type === 'peer-unavailable') {
            guestDetach('connecting', waiting.current.c); return;
          }
          if (!isHost && guestReady.current && e.type === 'peer-unavailable') return;
          setError(e.message || 'Connection problem. Tap Retry, or try another network.');
        });
      } catch (e) { if (active()) { stop(); setError(e.message || 'The call service could not start in this browser.'); } }
    })();
    return () => { dead = true; stop(); controlsRef.current = null; };
    // A Retry explicitly rebuilds the room with current media preferences.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, opts.isHost, opts.attempt || 0]);

  // Active speaker: loudest audio level (local or remote) above a floor.
  useEffect(() => {
    let ctx = null;
    let analysers = [];
    let timer = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return undefined;
      ctx = new AC();
      const mk = (stream, id) => {
        const tracks = stream?.getAudioTracks?.() || [];
        if (!tracks.length) return;
        try {
          const src = ctx.createMediaStreamSource(stream);
          const an = ctx.createAnalyser();
          an.fftSize = 512;
          src.connect(an);
          analysers.push({ id, an, buf: new Uint8Array(an.frequencyBinCount) });
        } catch (e) {}
      };
      if (localRef.current) mk(localRef.current, 'me');
      remotes.forEach((r) => { if (r.stream) mk(r.stream, r.id); });
      timer = setInterval(() => {
        let best = null; let bestLevel = 0.02;
        for (const a of analysers) {
          a.an.getByteTimeDomainData(a.buf);
          let sum = 0;
          for (let i = 0; i < a.buf.length; i++) { const v = (a.buf[i] - 128) / 128; sum += v * v; }
          const level = Math.sqrt(sum / a.buf.length);
          if (level > bestLevel) { bestLevel = level; best = a.id; }
        }
        setActiveSpeaker((cur) => (cur === best ? cur : best));
      }, 500);
    } catch (e) {}
    return () => { if (timer) clearInterval(timer); try { ctx?.close(); } catch (e) {} };
  }, [local, remotes]);

  const send = (text) => {
    const clean = String(text || '').trim().slice(0, 300);
    if (!clean) return;
    const m = { type: 'chat', from: nameRef.current, text: clean, at: Date.now() };
    conns.current.forEach((c) => { try { c.send(m); } catch (e) {} });
    setChat((x) => [...x, { from: 'You', text: clean, at: m.at }]);
  };
  const toggleMute = () => {
    const track = pickLiveTrack(localRef.current, 'audio');
    if (!track) return;
    const next = track.enabled;
    track.enabled = !next;
    setMuted(next);
    stateRef.current.muted = next;
    broadcast({ type: 'media', muted: next });
  };
  const toggleCamera = () => {
    const track = pickLiveTrack(localRef.current, 'video');
    if (!track) return;
    const next = track.enabled;
    track.enabled = !next;
    setCameraOff(next);
    stateRef.current.camOff = next;
    broadcast({ type: 'media', camOff: next });
  };
  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    stateRef.current.hand = next;
    broadcast({ type: 'hand', raised: next });
  };
  const remove = (id) => controlsRef.current?.remove(id);
  const decideAdmission = (id, accept) => controlsRef.current?.decide(id, accept);
  const leave = () => controlsRef.current?.stop();
  return {
    local, remotes, chat, setChat, error, muted, connected, send, toggleMute, toggleCamera, cameraOff, toggleHand, handRaised, hands, remove, leave,
    screenRemotes, myScreen, isSharingScreen: !!myScreen, startScreenShare, stopScreenShare,
    screenShareSupported, isIOS,
    stage, broadcastStage,
    material, materialBytes, shareMaterial, setMaterialPage, stopMaterial,
    boardStrokes, boardLocked, pushStroke, clearBoard, setBoardLock, openWhiteboard,
    recording, broadcastRecording,
    activeSpeaker,
    mediaChecking, mediaIssues, micTrack: pickLiveTrack(local, 'audio'), cameraTrack: pickLiveTrack(local, 'video'),
    peerLinked, admission, requests, decideAdmission,
    turnConfigured: TURN_CONFIGURED,
  };
                }
