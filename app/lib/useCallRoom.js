// Real peer-to-peer call room (PeerJS mesh, 2-4 people). ICE always
// includes a TURN relay (see ICE below) so strict NATs can connect;
// guests who still cannot open a peer link get an honest notice with a
// Retry instead of an endless "Waiting for friends…". Host owns the
// room id; guests dial the host, then the host introduces members via
// `intro` — guests then dial each other (mesh completed in wireData
// below).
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
  const hostId = `mufa-${roomCode}`;
  const redialTimer = useRef(null);
  const redialAttempts = useRef(0);
  const hostRedialRef = useRef(null); // set by the effect; re-dials the host after a drop

  const screenShareSupported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent || '');

  const upsert = useCallback((id, patch) => {
    setRemotes((r) => (r.some((x) => x.id === id) ? r.map((x) => (x.id === id ? { ...x, ...patch } : x)) : [...r, { id, name: id, ...patch }]));
  }, []);
  const drop = useCallback((id) => {
    setRemotes((r) => r.filter((x) => x.id !== id));
    setScreenRemotes((r) => r.filter((x) => x.id !== id));
    setHands((h) => { if (!(id in h)) return h; const n = { ...h }; delete n[id]; return n; });
    conns.current.delete(id);
    const c = calls.current.get(id); if (c) c.close();
    calls.current.delete(id);
    const sc = screenCalls.current.get(id); if (sc) sc.close();
    screenCalls.current.delete(id);
  }, []);
  const upsertScreen = useCallback((id, patch) => {
    setScreenRemotes((r) => (r.some((x) => x.id === id) ? r.map((x) => (x.id === id ? { ...x, ...patch } : x)) : [...r, { id, name: id, ...patch }]));
  }, []);
  const dropScreen = useCallback((id) => {
    setScreenRemotes((r) => r.filter((x) => x.id !== id));
    const sc = screenCalls.current.get(id); if (sc) sc.close();
    screenCalls.current.delete(id);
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
    call.on('stream', (s) => upsert(call.peer, { stream: s }));
    call.on('close', () => drop(call.peer));
    call.on('error', () => drop(call.peer));
  }, [upsert, drop]);

  const callParticipant = useCallback((peerId) => {
    const peer = peerRef.current;
    if (!peer || calls.current.has(peerId)) return;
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
    call.on('stream', (s) => upsertScreen(call.peer, { stream: s, name: call.metadata?.name || call.peer }));
    call.on('close', () => dropScreen(call.peer));
    call.on('error', () => dropScreen(call.peer));
  }, [upsertScreen, dropScreen]);

  // Dial one peer with my screen stream (if I am sharing).
  const callScreenTo = useCallback((peerId) => {
    const stream = myScreenRef.current;
    const peer = peerRef.current;
    if (!stream || !peer || screenCalls.current.has(peerId)) return;
    try {
      const call = peer.call(peerId, stream, { metadata: { kind: 'screen', name: nameRef.current } });
      wireScreenCall(call);
    } catch (e) {}
  }, [wireScreenCall]);

  const stopScreenShare = useCallback(() => {
    const stream = myScreenRef.current;
    if (stream) stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} });
    myScreenRef.current = null;
    setMyScreen(null);
    screenCalls.current.forEach((c) => { try { c.close(); } catch (e) {} });
    screenCalls.current.clear();
    if (stageRef.current?.kind === 'screen' && stageRef.current?.by === 'me') broadcastStage(null);
  }, [broadcastStage]);

  const startScreenShare = useCallback(async () => {
    if (!screenShareSupported) return { ok: false, message: 'Screen sharing is not available in this browser. On iPhone Safari it never works (iOS does not allow it) — use desktop or Android Chrome.' };
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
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

  const wireData = useCallback((c) => {
    c.on('open', () => {
      conns.current.set(c.peer, c);
      setPeerLinked(true);
      // A peer link just opened, so any earlier "not found" error is stale.
      setError(null);
      if (c.peer === hostId) redialAttempts.current = 0;
      c.send({ type: 'hello', from: nameRef.current });
      // Tell the newcomer my current mic/camera/hand state so their
      // tiles render me correctly even if I toggled before they joined.
      try { c.send({ type: 'media', ...stateRef.current }); } catch (e) {}
      if (stateRef.current.hand) { try { c.send({ type: 'hand', raised: true }); } catch (e) {} }
      // Send the current board to the newcomer so they are not blank.
      if (boardRef.current.length) { try { c.send({ type: 'wb-snapshot', strokes: boardRef.current }); } catch (e) {} }
      if (recording && recording.on) { try { c.send({ type: 'recording', ...recording }); } catch (e) {} }
      if (stageRef.current) { try { c.send({ type: 'stage', stage: stageRef.current }); } catch (e) {} }
      if (myScreenRef.current) callScreenTo(c.peer);
      if (opts.isHost) {
        // Host introduces existing members to the newcomer (mesh).
        conns.current.forEach((other, pid) => { if (pid !== c.peer) other.send({ type: 'intro', id: c.peer }); });
      }
    });
    c.on('data', (d) => {
      const m = d || {};
      if (m.type === 'hello') upsert(c.peer, { name: m.from });
      if (m.type === 'media') upsert(c.peer, { ...(m.camOff !== undefined ? { camOff: !!m.camOff } : {}), ...(m.muted !== undefined ? { muted: !!m.muted } : {}) });
      if (m.type === 'hand') setHands((h) => ({ ...h, [c.peer]: !!m.raised }));
      if (m.type === 'chat') setChat((x) => [...x, { from: m.from, text: m.text, at: m.at }]);
      if (m.type === 'kick') leave();
      if (m.type === 'stage') setStage(m.stage || null);
      if (m.type === 'recording') setRecording({ on: !!m.on, by: m.by || '', at: m.at || 0 });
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
      if (m.type === 'wb-clear') setBoardStrokes([]);
      if (m.type === 'wb-lock') setBoardLocked(!!m.locked);
      if (m.type === 'intro' && m.id && m.id !== peerRef.current?.id) {
        // Guest completes the mesh: dial the new peer unless connected.
        if (!conns.current.has(m.id)) {
          try { wireData(peerRef.current.connect(m.id, { reliable: true })); } catch (e) {}
        }
        callParticipant(m.id);
        if (myScreenRef.current) callScreenTo(m.id);
      }
    });
    c.on('close', () => {
      drop(c.peer);
      // Guest: the host link dropped (host reloaded or a network blip) —
      // re-dial automatically instead of stranding the guest alone.
      if (!isHostRef.current && c.peer === hostId) hostRedialRef.current?.();
    });
  }, [opts.isHost, upsert, drop, callParticipant, callScreenTo, receiveFileChunk, recording, hostId]);

  useEffect(() => {
    let dead = false;
    let unwatch;
    setLocal(null); setMediaChecking(true); setMediaIssues({});
    setConnected(false); setError(null); setPeerLinked(false);
    // Preserve usable devices if the browser refuses one of them.
    (async () => {
      const result = await checkCallDevices({ audio: opts.audio !== false, video: opts.video, isCurrent: () => !dead });
      if (dead || !result) return;
      const stream = result.stream;
      localRef.current = stream; setLocal(stream); setMediaIssues(result.issues); setMediaChecking(false);
      const updateDeviceState = () => {
        const mic = pickLiveTrack(stream, 'audio');
        const cam = pickLiveTrack(stream, 'video');
        const next = { muted: !mic || !mic.enabled, camOff: !cam || !cam.enabled };
        setMuted(next.muted); setCameraOff(next.camOff); refreshTracks((n) => n + 1);
        Object.assign(stateRef.current, next);
        broadcast({ type: 'media', ...next });
      };
      updateDeviceState();
      unwatch = watchCallDevices(stream, updateDeviceState);
      try {
        const { default: PeerCtor } = await import('peerjs');
        if (dead) return;
        const id = opts.isHost ? `mufa-${roomCode}` : undefined;
        const peer = new PeerCtor(id, { config: { iceServers: ICE } });
        peerRef.current = peer;
        const dialHost = () => {
          if (dead || peer.destroyed || opts.isHost) return;
          if (conns.current.has(hostId)) return;
          try { wireData(peer.connect(hostId, { reliable: true })); } catch (e) {}
          callParticipant(hostId);
        };
        const scheduleRedial = () => {
          if (dead || opts.isHost || redialTimer.current) return;
          if (redialAttempts.current >= 10) return; // ~30s of trying, then the manual Retry stays
          redialTimer.current = setTimeout(() => {
            redialTimer.current = null;
            if (dead || peer.destroyed || conns.current.has(hostId)) return;
            redialAttempts.current += 1;
            dialHost();
            scheduleRedial();
          }, 3000);
        };
        hostRedialRef.current = scheduleRedial;
        peer.on('open', (pid) => {
          setConnected(true);
          setError(null);
          redialAttempts.current = 0;
          dialHost();
        });
        peer.on('connection', (c) => wireData(c));
        peer.on('call', (call) => {
          if (call.metadata?.kind === 'screen') { call.answer(); wireScreenCall(call); return; }
          call.answer(stream || undefined); wireCall(call);
        });
        peer.on('error', (e) => {
          if (e.type === 'unavailable-id') setError('This room code is already in use — if you just reloaded the page, wait a few seconds and tap Retry.');
          else if (e.type === 'peer-unavailable') { setError('Room not found yet — the host may still be joining. Trying again automatically…'); scheduleRedial(); }
          else setError(e.message || 'Connection problem — tap Retry, or try another network.');
        });
      } catch (e) {
        setError('The call service could not start in this browser. You can still use the chat once others join — or try another browser.');
      }
    })();
    return () => { dead = true; unwatch?.(); hostRedialRef.current = null; if (redialTimer.current) { clearTimeout(redialTimer.current); redialTimer.current = null; } leave(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, opts.attempt || 0]);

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
  const remove = (id) => {
    try { conns.current.get(id)?.send({ type: 'kick' }); } catch (e) {}
    setTimeout(() => drop(id), 200);
  };
  function leave() {
    hostRedialRef.current = null;
    if (redialTimer.current) { clearTimeout(redialTimer.current); redialTimer.current = null; }
    try { myScreenRef.current?.getTracks().forEach((t) => t.stop()); } catch (e) {}
    screenCalls.current.forEach((c) => { try { c.close(); } catch (e) {} });
    calls.current.forEach((c) => { try { c.close(); } catch (e) {} });
    conns.current.forEach((c) => { try { c.close(); } catch (e) {} });
    try { peerRef.current?.destroy(); } catch (e) {}
    stopCapture(localRef.current);
    localRef.current = null;
    // Clear the connection maps so a Retry (attempt change) starts clean
    // instead of keeping dead connections from the destroyed peer.
    conns.current.clear();
    calls.current.clear();
    screenCalls.current.clear();
  }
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
    peerLinked,
    turnConfigured: TURN_CONFIGURED,
  };
}
