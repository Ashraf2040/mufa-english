'use client';
import { useState, useEffect, useRef } from 'react';
import { listEnglishVoices, pickRehamVoice, pickSecondVoice, speakLine, stopSpeak } from '../lib/speech';
import { displaySpeaker } from '../lib/personalize';
import dialogueAudio from '../data/dialogueAudio.json';
import dialogueAudioUs from '../data/dialogueAudioUs.json';
import { varietyOrDefault, audioUrl } from '../lib/variety';
import { stopLessonAudio } from '../lib/useLessonAudio';

// Dialogue Player: plays a conversation line by line with TWO voices,
// like two people talking — Reham's voice for the first speaker, a
// different English voice (a male voice when the device has one) for
// the second. The current line is highlighted as it is spoken.
// Fixed Real Life dialogues use one same-origin recording per scene. Other lesson
// scenes keep their existing browser speech path.
export default function DialoguePlayer({ title, task, lines, first, onClose, sceneId }) {
  const safeLines = Array.isArray(lines) ? lines.filter((l) => l && l.text) : [];
  const linesRef = useRef(safeLines);
  linesRef.current = safeLines;
  const gbCues = dialogueAudio[sceneId]?.length === safeLines.length ? dialogueAudio[sceneId] : null;
  const usCues = dialogueAudioUs[sceneId]?.length === safeLines.length ? dialogueAudioUs[sceneId] : null;
  const preferUs = varietyOrDefault() === 'american';
  // Only the chosen variety's recording is used; never the opposite accent.
  const sceneCues = preferUs ? usCues : gbCues;
  const recorded = !!safeLines.length && !!sceneCues;
  const sceneVariety = preferUs ? 'American' : 'British';
  const audio = useRef(null);
  const [voices, setVoices] = useState(null); // { a, b, twoVoices } once loaded
  const [audioErr, setAudioErr] = useState('');
  const [idx, setIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const runRef = useRef(0);
  const playingRef = useRef(false);
  const idxRef = useRef(-1);
  const voicesRef = useRef(null);

  const NO_VOICE_MSG = 'No English voice was found on this device, so audio cannot play. Try another browser (Chrome works best) or check your device language settings.';

  // Distinct speakers, in order of first appearance.
  function speakersOf(ls) {
    const spk = [];
    ls.forEach((l) => { if (l && l.who && !spk.includes(l.who)) spk.push(l.who); });
    return spk;
  }
  function voiceFor(who) {
    const info = voicesRef.current;
    if (!info || !info.a) return { voice: null, rate: 0.78, pitch: 0.95 };
    const si = Math.max(0, speakersOf(linesRef.current).indexOf(who));
    const second = si % 2 === 1;
    if (info.twoVoices) {
      return second
        ? { voice: info.b, rate: 0.9, pitch: 1.0 }
        : { voice: info.a, rate: 0.78, pitch: 0.95 };
    }
    // One voice on this device: same voice, second speaker lower/slower
    // so the two speakers still sound different. Said honestly in the UI.
    return second
      ? { voice: info.a, rate: 0.72, pitch: 0.7 }
      : { voice: info.a, rate: 0.78, pitch: 0.95 };
  }

  async function speakChain(start, token) {
    const ls = linesRef.current;
    for (let i = start; i < ls.length; i++) {
      if (token !== runRef.current || !playingRef.current) return;
      idxRef.current = i;
      setIdx(i);
      setFinished(false);
      const ok = await speakLine(ls[i].text, voiceFor(ls[i].who));
      if (token !== runRef.current || !playingRef.current) return;
      if (!ok) {
        // The line did not play (no voice, blocked audio, ...). Stop
        // instead of racing through the rest in silence.
        playingRef.current = false;
        setPlaying(false);
        setAudioErr('Audio stopped unexpectedly on this device — tap the line again, or try another browser (Chrome works best).');
        return;
      }
    }
    if (token === runRef.current && playingRef.current) {
      playingRef.current = false;
      setPlaying(false);
      setFinished(true);
    }
  }

  function useRecordedTime() {
    if (!recorded || !playingRef.current || !audio.current) return;
    let i = sceneCues.findIndex(t => t > audio.current.currentTime) - 1;
    if (i === -2) i = sceneCues.length - 1;
    i = Math.max(0, i);
    if (i !== idxRef.current) { idxRef.current = i; setIdx(i); }
  }
  function playRecording(i, resume = false) {
    const player = audio.current;
    if (!player) return;
    stopLessonAudio(); stopSpeak();
    const token = ++runRef.current;
    setAudioErr(''); setFinished(false);
    idxRef.current = i; setIdx(i);
    playingRef.current = true; setPlaying(true);
    const fail = () => {
      if (token !== runRef.current || !playingRef.current) return;
      pause();
      setAudioErr('Audio could not play. Check your connection, then tap Play again.');
    };
    player.onerror = fail;
    try {
      // Media start runs directly in the tap; seeking to a line works on the
      // same native element, without starting a new audio source for every line.
      if (!resume) player.currentTime = sceneCues[i];
      Promise.resolve(player.play()).catch(fail);
    } catch { fail(); }
  }
  function playFrom(i, resume = false) {
    if (!linesRef.current.length) return;
    if (recorded) { playRecording(i, resume); return; }
    if (!voicesRef.current) { setAudioErr('Audio is still loading — tap Play again in a moment.'); return; }
    if (!voicesRef.current.a) { setAudioErr(NO_VOICE_MSG); return; }
    stopLessonAudio(); stopSpeak(); setAudioErr('');
    const token = ++runRef.current;
    playingRef.current = true;
    setPlaying(true);
    setFinished(false);
    idxRef.current = i;
    setIdx(i);
    speakChain(i, token);
  }
  function pause() {
    runRef.current += 1;
    playingRef.current = false;
    if (audio.current) { audio.current.onerror = null; audio.current.pause(); }
    stopSpeak();
    setPlaying(false);
  }
  function restart() { playFrom(0); }
  function replayLine() { if (idxRef.current >= 0) playFrom(idxRef.current); }
  function close() {
    pause();
    onClose();
  }

  // Load voices once. Nothing plays until they are ready.
  useEffect(() => {
    if (recorded) return;
    let live = true;
    listEnglishVoices().then((vs) => {
      if (!live) return;
      if (!vs.length) { setAudioErr(NO_VOICE_MSG); return; }
      const a = pickRehamVoice(vs);
      const b = pickSecondVoice(vs, a);
      const info = { a, b, twoVoices: !!b };
      voicesRef.current = info;
      setVoices(info);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorded]);

  // Stop everything on unmount, and pause when the tab is hidden.
  useEffect(() => {
    const player = audio.current;
    const onHide = () => { if (document.hidden && playingRef.current) pause(); };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      runRef.current += 1;
      playingRef.current = false;
      if (player) { player.onerror = null; player.pause(); }
      stopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = safeLines.length;
  const progress = idx < 0 ? 0 : Math.round(((idx + 1) / total) * 100);
  return (
    <div className="modal-back" onClick={close}>
      <div className="modal" role="dialog" aria-label={`Dialogue player — ${title}`} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <p style={{ margin: 0 }}><span className="pill">🎭 Dialogue</span></p>
            <h2 style={{ margin: '4px 0' }}>{title}</h2>
            {task && <p className="muted" style={{ margin: 0 }}>Task: {task}</p>}
          </div>
          <button className="btn ghost btn-sm" onClick={close} aria-label="Close dialogue player" style={{ minHeight: 44, minWidth: 44 }}>✕</button>
        </div>
        {recorded && <>
          <audio ref={audio} src={audioUrl('dialogue-audio', `${sceneId}.mp3`)} preload="none" onTimeUpdate={useRecordedTime} onEnded={() => {
            if (!playingRef.current) return;
            playingRef.current = false; setPlaying(false); setFinished(true);
          }} />
          <p className="small">Two recorded synthetic {sceneVariety} English voices.</p>
        </>}
        {audioErr && <div className="error" role="alert">🔇 {audioErr}</div>}
        {voices && (
          <p className="small" style={{ marginTop: 8 }}>
            {voices.twoVoices
              ? `🎙️ Two voices: ${voices.a?.name || 'Voice 1'} • ${voices.b?.name || 'Voice 2'}`
              : 'ℹ️ Your device has one English voice, so the two speakers sound similar — the second one speaks a little lower.'}
          </p>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <b>{idx >= 0 ? `Line ${idx + 1} of ${total}` : `${total} lines`}</b>
          {playing && <span className="pill">🔊 Playing…</span>}
          {finished && <span className="pill">✅ Finished</span>}
        </div>
        <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${progress}%` }} /></div>
        <div className="script" aria-live="polite">
          {safeLines.map((l, i) => {
            const speaking = playing && i === idx;
            return (
              <button key={i} type="button" className={`dlg-line ${i === idx ? 'current' : ''} ${speaking ? 'speaking' : ''}`}
                onClick={() => playFrom(i)} aria-label={`Play from line ${i + 1}, ${displaySpeaker(l.who, first)}: ${l.text}`}>
                <span className="who">{displaySpeaker(l.who, first)}{speaking ? ' — 🔊 speaking…' : ''}</span>
                {l.text}
              </button>
            );
          })}
        </div>
        <div className="dlg-controls">
          {playing
            ? <button className="btn" onClick={pause}>⏸ Pause</button>
            : <button className="btn" onClick={() => playFrom(idx >= 0 && !finished ? idx : 0, idx >= 0 && !finished)} disabled={!recorded && !voices?.a}>▶ {idx >= 0 && !finished ? 'Resume' : finished ? 'Play again' : 'Play'}</button>}
          <button className="btn soft" onClick={restart} disabled={!recorded && !voices?.a}>↺ Restart</button>
          <button className="btn soft" onClick={replayLine} disabled={(!recorded && !voices?.a) || idx < 0}>🔁 Replay line</button>
          <button className="btn ghost" onClick={close}>✕ Close</button>
        </div>
        <p className="small">Tap any line to hear the dialogue from there. {finished ? 'Well done — now try acting it out yourself!' : 'Listen first, then act it out yourself.'}</p>
      </div>
    </div>
  );
}
