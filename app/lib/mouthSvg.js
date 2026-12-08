// Original anatomical-style sagittal mouth diagram generator (drawn from parameters). No external art.
const f1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(pts) {
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d;
}
const arrow = (d, col = '#2f7fd8', dash = '') =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''} marker-end="url(#ah)"/>`;
const label = (t, lx, ly, fx, fy, right) =>
  `<g><line x1="${right ? lx - 3 : lx + 4}" y1="${ly - 4}" x2="${fx}" y2="${fy}" stroke="#51606f" stroke-width="1"/><circle cx="${fx}" cy="${fy}" r="2.4" fill="#51606f"/><text x="${right ? lx : lx - 112}" y="${ly}" font-size="11.5" font-family="Arial,Helvetica,sans-serif" fill="#26323f" font-weight="600">${t}</text></g>`;

// p: {sym, kind, voiced, jaw 0-1, round 0-1, lipLift (lower lip up, px), b,m,f,t (tongue raise 0-1), tipFwd, tipY, velum:'up'|'down', flow:'none'|'vowel'|'stream'|'burst'|'nasal'|'side', focus:[x,y], key, contact:[[x,y]..]}
export function mouthSvg(p) {
  const jaw = p.jaw ?? 0.2, jy = jaw * 36, vy = 300 + jaw * 36 * 0.2, rnd = (p.round ?? 0) * 13;
  const lift = p.lipLift ?? 0;
  const palY = { b: 168, m: 156, f: 163, n: 170, t: 172 };
  const rest = { b: 214, m: 202, f: 199, n: 198, t: 199 };
  const ty = (k, r) => lerp(rest[k] + jy * 0.9, palY[k] + 3, r);
  const tipR = p.t ?? 0, tipX = 303 + (p.tipFwd ?? 0);
  const tipY = p.tipY ?? ty('t', tipR);
  const top = [
    [183, 268 + jy * 0.2], [196, ty('b', (p.b ?? 0) * 0.7)], [214, ty('b', p.b ?? 0)], [240, ty('m', p.m ?? 0)], [270, ty('f', p.f ?? 0)],
    [291, ty('n', lerp(p.f ?? 0, tipR, 0.6))], [tipX, tipY],
  ];
  const floor = [[tipX - 2, tipY + 9], [272, 244 + jy], [236, 262 + jy * 0.8], [200, 282 + jy * 0.5], [160, 300 + jy * 0.2]];
  const tongueD = smooth(top) + ' ' + smooth([top[top.length - 1], ...floor]).replace(/^M[^C]*/, '') + ' Z';
  const velTip = p.velum === 'down' ? [168, 204] : [174, 170];
  const nasalOpen = p.velum === 'down';
  const cav = `M305,${199 + 0} L297,171 Q285,162 262,157 Q232,153 207,160 Q190,162 ${velTip[0] + 8},${velTip[1] - 6} L${velTip[0]},${velTip[1]} Q${velTip[0] - 8},${velTip[1] + 4} ${velTip[0] - 12},${velTip[1] - 4} L152,170 L150,300 L160,${300 + jy * 0.2} L200,${282 + jy * 0.5} L236,${262 + jy * 0.8} L272,${244 + jy} L304,${204 + jy} Z`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-125 0 530 400" width="530" height="400" role="img" aria-label="Mouth cross-section for /${p.sym}/">
<defs>
<linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4d3b3"/><stop offset="1" stop-color="#e1ae86"/></linearGradient>
<linearGradient id="cav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b24f58"/><stop offset="1" stop-color="#8a3039"/></linearGradient>
<linearGradient id="tong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08790"/><stop offset="0.55" stop-color="#d9606c"/><stop offset="1" stop-color="#b4404f"/></linearGradient>
<linearGradient id="lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0777d"/><stop offset="1" stop-color="#b44550"/></linearGradient>
<linearGradient id="tooth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffdf7"/><stop offset="1" stop-color="#e6dfcf"/></linearGradient>
<linearGradient id="nasal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b9b1"/><stop offset="1" stop-color="#e49a98"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffd84a" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>
<filter id="sh" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>
<marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#2f7fd8"/></marker>
</defs>
<rect x="-125" y="0" width="530" height="400" fill="#f7f9fc"/>
<text x="-116" y="52" font-size="46" font-weight="700" font-family="Georgia,'Times New Roman',serif" fill="#10375c">/${p.sym}/</text>
<text x="-116" y="74" font-size="12.5" font-family="Arial,Helvetica,sans-serif" fill="#51606f">${p.kind}${p.voiced === undefined ? '' : p.voiced ? ' · voiced' : ' · voiceless'}</text>
<!-- head section -->
<path d="M70,12 L255,12 Q290,40 305,95 L312,112 Q334,122 345,136 Q348,147 336,151 L322,153 Q327,164 322,174 L312,190 L305,199 L240,215 L232,296 L222,345 L70,345 Z" fill="url(#skin)" stroke="#a9744f" stroke-width="1.6"/>
<path d="M82,30 L250,30 Q276,52 290,98" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" filter="url(#sh)"/>
<!-- nasal cavity + bone -->
<path d="M330,142 Q300,132 250,128 Q190,124 160,132 L154,170 L207,160 Q232,153 262,157 Q285,162 297,171 L304,160 Q318,150 330,142 Z" fill="url(#nasal)" stroke="#b86a6a" stroke-width="1"/>
<path d="M300,156 L297,171 Q285,162 262,157 Q232,153 207,160 L190,163 L190,150 Q232,146 262,148 Q290,152 300,156 Z" fill="#f6ead9" stroke="#b9a58b" stroke-width="1"/>
<path d="M155,134 Q215,128 295,134" fill="none" stroke="#c97c7c" stroke-width="1" stroke-dasharray="3 3"/>
<!-- lower jaw skin -->
<g transform="translate(${f1(-jy * 0.12)},${f1(jy)})"><path d="M300,224 Q326,228 324,248 Q322,264 300,278 L236,294 L232,296 L205,262 L205,215 Z" fill="url(#skin)" stroke="#a9744f" stroke-width="1.6"/></g>
<!-- oral cavity -->
<path d="${cav}" fill="url(#cav)"/>
<!-- velum -->
<path d="M207,160 Q192,162 ${velTip[0] + 10},${velTip[1] - 8} Q${velTip[0] + 2},${velTip[1] - 2} ${velTip[0]},${velTip[1]} Q${velTip[0] + 6},${velTip[1] + 6} ${velTip[0] + 12},${velTip[1] + 2} Q${velTip[0] + 22},${velTip[1] - 6} 212,170 Q226,166 240,163 L262,164 L262,157 Q232,153 207,160 Z" fill="#d97b80" stroke="#8a2f36" stroke-width="1"/>
<ellipse cx="${velTip[0] + 4}" cy="${velTip[1] + 7}" rx="3.4" ry="6" fill="#c8626b" stroke="#8a2f36" stroke-width=".8"/>
<path d="M297,171 Q285,163 262,158 Q232,154 212,161 M286,166 l-4,4 M276,163 l-3,4 M266,161 l-3,4" fill="none" stroke="#9c4a4f" stroke-width="1.2" opacity=".7"/>
<!-- tongue -->
<path d="${tongueD}" fill="url(#tong)" stroke="#8d2f3d" stroke-width="1.6" stroke-linejoin="round"/>
<path d="${smooth(top.map((q, i) => [q[0] - (i === 0 ? 0 : 0), q[1] + 7]).slice(1, -1))}" fill="none" stroke="#ffd0d3" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" filter="url(#sh)"/>
<path d="M214,${f1(top[2][1] + 16)} q18,8 36,2 M238,${f1(top[3][1] + 20)} q18,6 34,-2" fill="none" stroke="#a63947" stroke-width="1" opacity=".5"/>
${p.end ? (() => { const e = { ...p, ...p.end }; const ejy = (e.jaw ?? 0.2) * 36; const eT = (k, r) => lerp(rest[k] + ejy * 0.9, palY[k] + 3, r); const pts = [[196, eT('b', (e.b ?? 0) * 0.7)], [214, eT('b', e.b ?? 0)], [240, eT('m', e.m ?? 0)], [270, eT('f', e.f ?? 0)], [291, eT('n', lerp(e.f ?? 0, e.t ?? 0, 0.6))], [303, eT('t', e.t ?? 0)]]; return `<path d="${smooth(pts)}" fill="none" stroke="#ffe27a" stroke-width="3.4" stroke-dasharray="7 5" stroke-linecap="round"/>` + arrow(`M${f1(top[3][0])},${f1(top[3][1] - 2)} L${f1(pts[3][0])},${f1(pts[3][1] - 2)}`, '#ffe27a'); })() : ''}
<g fill="#ffb3b9" opacity=".45">${top.slice(2,6).map((q,i)=>`<circle cx="${q[0]-4}" cy="${f1(q[1]+5)}" r="1.3"/><circle cx="${q[0]+6}" cy="${f1(q[1]+9)}" r="1.1"/>`).join('')}</g><!-- epiglottis & larynx -->
<path d="M186,264 Q178,250 182,236 Q190,246 194,262 Z" fill="#c8626b" stroke="#8a2f36" stroke-width=".8" transform="translate(0,${f1(jy * 0.25)})"/>
<path d="M150,172 L146,300 L158,330 L196,330 L190,300 L160,${300 + jy * 0.2}" fill="none" stroke="#a9744f" stroke-width="1.2" opacity="0"/>
<!-- teeth -->
<path d="M297,171 L307,171 Q310,185 307,197 L298,197 Q295,184 297,171 Z" fill="url(#tooth)" stroke="#b9ad96" stroke-width="1.1"/>
<g transform="translate(${f1(-jy * 0.12)},${f1(jy)})"><path d="M297,203 L307,203 Q310,214 307,224 L298,224 Q295,214 297,203 Z" fill="url(#tooth)" stroke="#b9ad96" stroke-width="1.1"/></g>
<!-- lips -->
<path d="M306,168 Q318,164 ${327 + rnd},176 Q${330 + rnd},186 ${314 + rnd},198 L306,198 Z" fill="url(#lip)" stroke="#8a3340" stroke-width="1.3"/>
<g transform="translate(${f1(-jy * 0.12)},${f1(jy - lift)})"><path d="M306,199 L314,199 Q${331 + rnd},202 ${329 + rnd},214 Q${326 + rnd},227 311,230 L306,230 Z" fill="url(#lip)" stroke="#8a3340" stroke-width="1.3"/></g>
`;
  // vocal cords
  s += `<path d="M150,${vy - 4} L150,345 L198,345 L198,${vy + 12} Q180,${vy + 4} 160,${vy - 2} Z" fill="url(#cav)" stroke="#8a2f36" stroke-width="1.2"/>`;
  s += `<path d="M150,${vy + 20} L160,${vy + 20} L158,${vy + 26} L150,${vy + 26} Z M198,${vy + 20} L186,${vy + 20} L188,${vy + 26} L198,${vy + 26} Z" fill="#f2a1a8" stroke="#6d2a33" stroke-width=".8"/>`;
  if (p.voiced) s += `<path d="M160,${vy + 22} q6,-6 12,0 t12,0" fill="none" stroke="#ffe27a" stroke-width="2.6"/><path d="M160,${vy + 30} q6,-6 12,0 t12,0" fill="none" stroke="#ffe27a" stroke-width="2.6"/>`;
  else s += `<path d="M168,${vy + 18} L168,${vy + 34} M180,${vy + 18} L180,${vy + 34}" stroke="#ffd0d3" stroke-width="1.6" stroke-dasharray="2 3"/>`;
  // airflow
  const fl = p.flow || 'vowel';
  const jj = jy;
  if (fl === 'vowel') s += arrow(`M176,${vy + 14} Q190,${200 + jj} 250,${196 + jj * 0.6} Q290,${196 + jj * 0.5} 352,${200 + jj * 0.5}`, '#2f7fd8', '2 6');
  if (fl === 'stream') s += arrow(`M176,${vy + 14} Q200,${240 + jj * 0.4} 262,${200 + jj * 0.3} Q300,${190 + jj * 0.3} 358,${196 + jj * 0.4}`, '#2f7fd8', '2 6');
  if (fl === 'burst') s += `<g fill="#2f7fd8" opacity=".85"><circle cx="268" cy="${200 + jj * 0.3}" r="2.6"/><circle cx="276" cy="${208 + jj * 0.3}" r="2.6"/><circle cx="260" cy="${206 + jj * 0.3}" r="2.6"/><circle cx="270" cy="${214 + jj * 0.3}" r="2.6"/></g>` + arrow(`M320,${204 + jj * 0.5} L368,${204 + jj * 0.5}`, '#2f7fd8');
  if (fl === 'nasal') s += arrow(`M176,${vy + 14} Q168,200 170,150 Q172,130 240,132 Q300,132 350,142`, '#2f7fd8', '2 6');
  if (fl === 'side') s += arrow(`M176,${vy + 14} Q215,${232 + jj * 0.3} 262,${236 + jj * 0.5} Q300,${236 + jj * 0.5} 330,${226 + jj}`, '#2f7fd8', '2 6');
  // focus glow
  if (p.focus) s += `<circle cx="${p.focus[0]}" cy="${p.focus[1]}" r="22" fill="url(#glow)"/><circle cx="${p.focus[0]}" cy="${p.focus[1]}" r="9" fill="none" stroke="#e8a900" stroke-width="2.4"/>`;
  // labels
  s += label('Nasal cavity', -8, 118, 215, 138) + label('Hard palate', -8, 146, 240, 152) + label('Soft palate', -8, 176, 188, 168) + label('Tongue', -8, 256, 214, 250) + label('Vocal cords', -8, 336, 150, vy + 20) + label('Teeth', 352, 124, 306, 182, true) + label('Lips', 352, 262, 326 + rnd, 214 + jy * 0.5, true);
  s = s.replace('x="234" ', 'x="234" ');
  // key box
  s += `<rect x="-118" y="352" width="516" height="40" rx="10" fill="#fff6d6" stroke="#e8c14a"/><text x="-106" y="369" font-size="12.5" font-weight="700" font-family="Arial,Helvetica,sans-serif" fill="#7a5a00">Key position</text><text x="-106" y="385" font-size="12" font-family="Arial,Helvetica,sans-serif" fill="#3a3a3a">${p.key}</text>`;
  s += `</svg>`;
  return s;
}
export const DEMO = {
  th: { sym: 'θ', kind: 'Consonant · fricative', voiced: false, jaw: 0.12, t: 0, tipFwd: 11, tipY: 205, m: 0.1, f: 0.2, b: 0, flow: 'stream', focus: [308, 206], key: 'Tongue tip lightly between the teeth. Blow air through the gap. No voice.', velum: 'up' },
  ii: { sym: 'iː', kind: 'Long vowel', voiced: true, jaw: 0.1, round: 0, f: 0.82, m: 0.7, b: 0.3, t: 0.2, flow: 'vowel', focus: [262, 176], key: 'Front of the tongue high and forward, close to the hard palate. Lips spread, smile.', velum: 'up' },
  k: { sym: 'k', kind: 'Consonant · stop', voiced: false, jaw: 0.25, b: 1, m: 0.45, f: 0.1, t: 0, flow: 'burst', focus: [205, 168], key: 'Back of the tongue presses the soft palate, air builds up, then releases with a pop. No voice.', velum: 'up' },
};
