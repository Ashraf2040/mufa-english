// Shared whiteboard: a canvas everyone in the room draws on.
// Strokes are sent to the room hook (which broadcasts them over the
// PeerJS data channel) when the pen is lifted; remote strokes arrive
// through `strokes` and are redrawn. The host can clear or lock it.
// New joiners receive the current strokes as a snapshot from a peer.
'use client';
import { useEffect, useRef, useState } from 'react';

const COLOURS = ['#0f766e', '#dc2626', '#2563eb', '#d97706', '#7c3aed', '#111827'];
const WIDTHS = [3, 6, 10];

export default function Whiteboard({ strokes, locked, canDraw, isHost, onStroke, onClear, onLock, canvasRef }) {
  const ref = useRef(null);
  const drawing = useRef(null);
  const [colour, setColour] = useState(COLOURS[0]);
  const [width, setWidth] = useState(6);
  const [eraser, setEraser] = useState(false);

  // Expose the canvas to the call recorder (stage capture).
  useEffect(() => { if (canvasRef) canvasRef.current = ref.current; return () => { if (canvasRef) canvasRef.current = null; }; }, [canvasRef]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    for (const s of strokes || []) {
      if (!s.points || s.points.length < 2) continue;
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = s.eraser ? 'destination-out' : 'source-over';
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * c.width, s.points[0].y * c.height);
      for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x * c.width, s.points[i].y * c.height);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }, [strokes]);

  function pos(e) {
    const c = ref.current;
    const r = c.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: (t.clientX - r.left) / r.width, y: (t.clientY - r.top) / r.height };
  }
  function start(e) {
    if (!canDraw) return;
    e.preventDefault();
    drawing.current = { colour: eraser ? '#ffffff' : colour, width, eraser, points: [pos(e)] };
  }
  function move(e) {
    if (!drawing.current) return;
    e.preventDefault();
    const p = pos(e);
    const d = drawing.current;
    const last = d.points[d.points.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 0.002) return;
    d.points.push(p);
    // Draw the new segment immediately for a live feel.
    const c = ref.current;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = d.colour;
    ctx.lineWidth = d.width;
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = d.eraser ? 'destination-out' : 'source-over';
    ctx.beginPath();
    ctx.moveTo(last.x * c.width, last.y * c.height);
    ctx.lineTo(p.x * c.width, p.y * c.height);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  function end() {
    if (!drawing.current) return;
    const d = drawing.current;
    drawing.current = null;
    if (d.points.length >= 2) onStroke(d);
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        {COLOURS.map((col) => (
          <button key={col} aria-label={`Pen colour ${col}`} onClick={() => { setColour(col); setEraser(false); }} style={{ width: 28, height: 28, borderRadius: '50%', background: col, border: !eraser && colour === col ? '3px solid #0f766e' : '2px solid #e2e8f0', cursor: 'pointer' }} />
        ))}
        {WIDTHS.map((w) => (
          <button key={w} className={`btn btn-sm ${width === w && !eraser ? '' : 'ghost'}`} onClick={() => { setWidth(w); setEraser(false); }}>{w === 3 ? 'Thin' : w === 6 ? 'Medium' : 'Thick'}</button>
        ))}
        <button className={`btn btn-sm ${eraser ? '' : 'ghost'}`} onClick={() => setEraser(true)}>🧽 Eraser</button>
        {isHost && <button className="btn ghost btn-sm" onClick={onClear}>Clear board</button>}
        {isHost && <button className={`btn btn-sm ${locked ? '' : 'ghost'}`} onClick={() => onLock(!locked)}>{locked ? '🔒 Locked — tap to unlock' : '🔓 Lock board'}</button>}
      </div>
      <canvas
        ref={ref}
        width={960}
        height={540}
        style={{ width: '100%', borderRadius: 12, border: '2px solid #0f766e', background: '#fff', touchAction: 'none', cursor: canDraw ? 'crosshair' : 'not-allowed', display: 'block' }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />
      {!canDraw && <p className="small" style={{ marginTop: 6 }}>{locked ? 'The host locked the whiteboard — you can watch, but not draw right now.' : 'Whiteboard is view-only for you right now.'}</p>}
      {canDraw && <p className="small" style={{ marginTop: 6 }}>Draw with your finger or mouse — everyone in the room sees it live. New friends joining see the board as it is now.</p>}
    </div>
  );
}
