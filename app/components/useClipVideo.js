'use client';
// Mount the shared lip-sync <video> into a container while a clip plays.
import { useEffect, useRef, useState } from 'react';
import { getClipVideo } from '../lib/speech';
export default function useClipVideo() {
  const box = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const h = (e) => {
      const d = e.detail || {};
      const v = getClipVideo();
      if (d.speaking && d.clip && v && box.current) { box.current.appendChild(v); setOn(true); }
      else if (!d.speaking) { setOn(false); }
    };
    window.addEventListener('mufa-mia-speaking', h);
    return () => window.removeEventListener('mufa-mia-speaking', h);
  }, []);
  return { box, on };
}
