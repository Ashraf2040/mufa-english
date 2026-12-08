'use client';
// Reham's REAL photo (face512, untinted) brought to life in the browser,
// zero cost, no server, no 3D figure: a small mesh warp of the jaw/lips
// driven by the spoken text (vowel/consonant openness, resynced on the
// speech engine's word boundaries), a dark mouth interior, natural
// blinking, breathing, a gentle head sway. Warps are kept tiny on
// purpose so she never looks distorted. Falls back to the still photo
// when canvas is unavailable or the user prefers reduced motion.
import { useEffect, useRef } from 'react';

const SRC = '/avatars/face512.png';
const N = 512;
const MX = 273, MY = 254; // mouth centre in the 512px photo
const EYES = [[222, 141], [322, 140]];
const G = 8; // grid cell px
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function openness(ch) {
  const c = (ch || ' ').toLowerCase();
  if ('a'.includes(c) && c) return 0.95;
  if (c === 'o') return 0.8;
  if (c === 'e') return 0.62;
  if (c === 'u') return 0.55;
  if (c === 'i' || c === 'y') return 0.42;
  if ('mbp'.includes(c) && c.trim()) return 0;
  if ('fv'.includes(c) && c.trim()) return 0.15;
  if ('ltdnszr'.includes(c) && c.trim()) return 0.3;
  if ('wqhgjkcx'.includes(c) && c.trim()) return 0.35;
  if (/[.,!?;:]/.test(c)) return 0;
  return 0.05;
}

export default function TalkingPhoto({ speaking = false, className = '', style = {}, alt = 'Reham' }) {
  const cv = useRef(null);
  const st = useRef({ speaking: false, text: '', idx: 0, t0: 0 });

  useEffect(() => { st.current.speaking = speaking; if (speaking && !st.current.text) st.current.t0 = performance.now(); }, [speaking]);

  useEffect(() => {
    const onEv = (e) => {
      const d = e.detail || {};
      const s = st.current;
      if (!d.speaking) { s.speaking = false; return; }
      if (d.text && d.text !== s.text) { s.text = d.text; s.idx = 0; }
      if (typeof d.charIndex === 'number') s.idx = d.charIndex;
      s.t0 = performance.now();
      s.speaking = true;
    };
    window.addEventListener('mufa-mia-speaking', onEv);
    return () => window.removeEventListener('mufa-mia-speaking', onEv);
  }, []);

  useEffect(() => {
    const canvas = cv.current;
    if (!canvas) return undefined;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const img = new Image();
    let raf = 0, dead = false;
    let mouth = 0, blink = 0, nextBlink = performance.now() + 1800, blinkStart = -1;
    let skin = 'rgb(205,160,128)';

    function triWarp(x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
      // map source tri (u,v) -> dest tri (x,y)
      const den = (u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1));
      if (!den) return;
      const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / den;
      const b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / den;
      const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / den;
      const d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / den;
      const e = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / den;
      const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / den;
      ctx.save();
      // expand the clip ~0.6px outward so no hairline seams show
      const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
      const ex = (x, y) => [x + Math.sign(x - cx) * 0.6, y + Math.sign(y - cy) * 0.6];
      const p0 = ex(x0, y0), p1 = ex(x1, y1), p2 = ex(x2, y2);
      ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.closePath(); ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }

    function disp(x, y, o) {
      const wx = Math.exp(-((x - MX) * (x - MX)) / (2 * 62 * 62));
      const jaw = ss(252, 272, y) * (1 - ss(300, 348, y)) * wx;
      const up = (1 - ss(232, 252, y)) * ss(226, 238, y) * wx;
      return [0, o * 13 * jaw - o * 1.6 * up];
    }

    function frame(now) {
      if (dead) return;
      const s = st.current;
      // --- mouth target from text position
      let target = 0;
      if (s.speaking && !reduce) {
        const cps = 13;
        if (s.text) {
          const pos = Math.floor(s.idx + ((now - s.t0) / 1000) * cps);
          if (pos >= s.text.length + 6) s.speaking = false;
          target = openness(s.text[Math.min(pos, s.text.length - 1)]);
        } else {
          target = 0.35 + 0.35 * Math.abs(Math.sin(now / 130)) * Math.abs(Math.sin(now / 410 + 1));
        }
      }
      mouth += (target - mouth) * 0.38;
      // --- blink
      if (!reduce) {
        if (blinkStart < 0 && now > nextBlink) { blinkStart = now; }
        if (blinkStart >= 0) {
          const k = (now - blinkStart) / 170;
          blink = k < 1 ? Math.sin(k * Math.PI) : 0;
          if (k >= 1) { blinkStart = -1; nextBlink = now + 2200 + Math.random() * 3200; }
        }
      }
      const t = now / 1000;
      const sway = reduce ? 0 : Math.sin(t * 0.6) * 0.010;
      const dx = reduce ? 0 : Math.sin(t * 0.43) * 1.6;
      const dy = reduce ? 0 : Math.sin(t * 0.9) * 1.1;
      const sc = 1.035 + (reduce ? 0 : Math.sin(t * 1.3) * 0.004);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, N, N);
      ctx.save();
      ctx.translate(N / 2 + dx, N / 2 + dy + 40);
      ctx.rotate(sway); ctx.scale(sc, sc);
      ctx.translate(-N / 2, -N / 2 - 40);
      ctx.drawImage(img, 0, 0);
      const o = mouth;
      if (o > 0.02) {
        // warped lower-face mesh
        for (let gy = 222; gy < 350; gy += G) {
          for (let gx = 170; gx < 380; gx += G) {
            const p = [[gx, gy], [gx + G, gy], [gx, gy + G], [gx + G, gy + G]].map(([x, y]) => { const [ox, oy] = disp(x, y, o); return [x + ox, y + oy]; });
            triWarp(p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1], gx, gy, gx + G, gy, gx, gy + G);
            triWarp(p[1][0], p[1][1], p[3][0], p[3][1], p[2][0], p[2][1], gx + G, gy, gx + G, gy + G, gx, gy + G);
          }
        }
        // mouth interior between the separated lips
        const cy = MY + o * 5.2, ry = Math.max(0.6, o * 7), rx = 20 + o * 8;
        ctx.save();
        ctx.beginPath(); ctx.ellipse(MX, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
        const gr = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
        gr.addColorStop(0, '#2a0f12'); gr.addColorStop(1, '#4a1a1f');
        ctx.fillStyle = gr; ctx.fillRect(MX - rx, cy - ry, rx * 2, ry * 2);
        ctx.fillStyle = 'rgba(245,240,232,.92)'; // upper teeth hint
        ctx.fillRect(MX - rx * 0.78, cy - ry, rx * 1.56, Math.min(ry * 0.55, 3.2));
        ctx.restore();
      }
      if (blink > 0.02) {
        EYES.forEach(([ex, ey]) => {
          ctx.save();
          ctx.beginPath(); ctx.ellipse(ex, ey, 21, 8.5, 0, 0, Math.PI * 2); ctx.clip();
          ctx.fillStyle = skin;
          ctx.fillRect(ex - 24, ey - 10, 48, 4 + blink * 15);
          ctx.restore();
          ctx.strokeStyle = 'rgba(60,35,28,.75)'; ctx.lineWidth = 1.3;
          ctx.beginPath();
          const ly = ey - 6 + blink * 12;
          ctx.moveTo(ex - 19, ly - 1); ctx.quadraticCurveTo(ex, ly + 2.5, ex + 19, ly - 1); ctx.stroke();
        });
      }
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }

    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 6; c.height = 6;
        const x = c.getContext('2d'); x.drawImage(img, 212, 118, 22, 10, 0, 0, 6, 6);
        const d = x.getImageData(0, 0, 6, 6).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; skin = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
      } catch (e) {}
      if (!dead) raf = requestAnimationFrame(frame);
    };
    img.src = SRC;
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, []);

  return <canvas ref={cv} width={N} height={N} className={className} style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain', ...style }} role="img" aria-label={alt} />;
}
