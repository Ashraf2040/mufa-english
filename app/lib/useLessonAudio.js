'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

let stopPrevious;
export function stopLessonAudio() { stopPrevious?.(); }

export function useLessonAudio(scope) {
  const audio = useRef(null);
  const request = useRef(0);
  const current = useRef(null);
  const [active, setActive] = useState(null);
  const [error, setError] = useState('');

  const stop = useCallback(() => {
    request.current++;
    if (stopPrevious === stop) stopPrevious = undefined;
    const player = audio.current;
    if (player) {
      player.onended = player.onerror = player.ontimeupdate = null;
      player.pause();
    }
    current.current = null;
    setActive(null);
  }, []);

  useEffect(() => {
    const player = audio.current;
    const onHidden = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      request.current++;
      if (stopPrevious === stop) stopPrevious = undefined;
      current.current = null;
      if (player) {
        player.onended = player.onerror = player.ontimeupdate = null;
        player.pause();
        player.removeAttribute('src');
        player.load();
      }
    };
  }, [scope, stop]);

  // segment: optional { start, end } in seconds to play one line out of a
  // shared scene recording instead of the whole file.
  function play(item, src, segment) {
    const player = audio.current;
    if (!player) return;
    const wasActive = current.current === item;
    stop();
    setError('');
    if (wasActive) return;
    stopPrevious?.();
    stopPrevious = stop;
    const token = request.current;
    current.current = item;
    const ended = () => { if (token === request.current) stop(); };
    const fail = () => {
      if (token !== request.current) return;
      stop();
      setError('This recording is not available in the chosen English variety yet. Check your connection, or switch variety in the menu.');
    };
    try {
      player.src = src;
      player.onended = ended;
      player.onerror = fail;
      if (segment && typeof segment.start === 'number') player.currentTime = segment.start;
      player.ontimeupdate = segment && typeof segment.end === 'number'
        ? () => { if (player.currentTime >= segment.end) ended(); }
        : null;
      // Call play directly from the tap, before any async work (iPhone Safari).
      const started = player.play();
      setActive({ item, loading: true });
      Promise.resolve(started).then(() => {
        if (token === request.current) setActive({ item, loading: false });
      }, fail);
    } catch { fail(); }
  }
  const label = (item, idle) => active?.item !== item
    ? idle : active.loading ? '⏹ Cancel audio' : '⏹ Stop audio';
  return { audio, error, play, stop, label };
}
