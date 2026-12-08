'use client';
// "My photo": the picture is cropped to a small square and kept ONLY on
// this device (browser storage). It is never uploaded.
import { useRef, useState } from 'react';
import { PHOTO_KEY, useMyPhoto } from './OverheadRoom';

export default function PhotoPicker() {
  const photo = useMyPhoto();
  const ref = useRef(null);
  const [err, setErr] = useState('');
  function onFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      try {
        const s = Math.min(img.width, img.height), c = document.createElement('canvas');
        c.width = c.height = 256;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
        localStorage.setItem(PHOTO_KEY, c.toDataURL('image/jpeg', 0.85));
        window.dispatchEvent(new Event('mufa-photo'));
        setErr('');
      } catch (x) { setErr('Could not save the photo on this device.'); }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { setErr('That file is not a photo I can read.'); URL.revokeObjectURL(url); };
    img.src = url;
    e.target.value = '';
  }
  function remove() { try { localStorage.removeItem(PHOTO_KEY); } catch (x) {} window.dispatchEvent(new Event('mufa-photo')); }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '10px 0' }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: photo ? `url(${photo}) center/cover` : '#cbd5e1', border: '3px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,.25)', flex: '0 0 auto' }} />
      <div style={{ flex: 1 }}>
        <b className="small">My photo</b>
        <div className="small muted">Shown as you in the interview room. Stays on this phone only; never uploaded.</div>
        <button className="btn soft btn-sm" onClick={() => ref.current && ref.current.click()}>{photo ? 'Change photo' : 'Add my photo'}</button>
        {photo && <button className="btn ghost btn-sm" style={{ marginLeft: 6 }} onClick={remove}>Remove</button>}
        <input ref={ref} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
        {err && <div className="error">{err}</div>}
      </div>
    </div>
  );
}
