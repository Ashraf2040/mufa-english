import { requireUser, isStorageError, storageErrorResponse } from '../../../../lib/auth';
import { lessonsFor, SKILLS } from '../../../../data/content';
export const dynamic = 'force-dynamic';
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (typeof v === 'number' ? v : (v && typeof v.score === 'number' ? v.score : null));

function studentStats(p, level) {
  const out = {};
  for (const sk of SKILLS) {
    const total = lessonsFor(level, sk).length;
    const sc = Object.entries(p.lessons || {}).filter(([k]) => k.startsWith(`${level}:${sk}:`)).map(([, v]) => num(v)).filter((x) => x !== null);
    out[sk] = { total, done: sc.length, avg: sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null };
  }
  return out;
}
const checksBlock = (p) => {
  const ck = (p && p.checks) || {};
  const g = (pre) => { const v = Object.entries(ck).filter(([k]) => k.startsWith(pre)).map(([, x]) => x); return { n: v.length, avg: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null }; };
  const ph = g('phonics:'), gr = g('grammar:'), wp = g('pattern:');
  const spv = Object.values((p && p.speak) || {}).filter((x) => typeof x === 'number');
  const spRow = `<tr><td>Say-it pronunciation practice (approximate, speech-recognition based)</td><td>${spv.length} words</td><td>${spv.length ? Math.round(spv.reduce((a, b) => a + b, 0) / spv.length) + '%' : '-'}</td></tr>`;
  const pl = p && p.placement;
  const plRow = pl ? `<tr><td>Placement test (${new Date(pl.at).toLocaleDateString('en-GB')})</td><td>${pl.correct} of ${pl.n}</td><td>Level ${pl.level}</td></tr>` : `<tr><td>Placement test</td><td>-</td><td>Not taken</td></tr>`;
  return `<h2>Level placement and quick checks</h2><table><tr><th>Area</th><th>Checked</th><th>Average (best scores) / result</th></tr>${plRow}${spRow}<tr><td>English sounds (Phonics)</td><td>${ph.n} of 44</td><td>${ph.avg === null ? '-' : ph.avg + '%'}</td></tr><tr><td>Word patterns (CVC, magic e, vowel teams...)</td><td>${wp.n}</td><td>${wp.avg === null ? '-' : wp.avg + '%'}</td></tr><tr><td>Grammar rules</td><td>${gr.n}</td><td>${gr.avg === null ? '-' : gr.avg + '%'}</td></tr></table>`;
};
const bar = (v) => `<div class="bar"><i style="width:${v ?? 0}%"></i></div>`;
const CSS = `*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:0;background:#eef7f5}
.page{width:210mm;min-height:297mm;margin:10px auto;background:#fff;padding:16mm 15mm;box-shadow:0 2px 14px #0002;position:relative}
.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #0f766e;padding-bottom:8px}
.logo{font-size:26px;font-weight:900;color:#0f766e}.logo span{color:#fb7185}.sub{font-size:11px;color:#64748b}
h1{font-size:20px;margin:14px 0 2px;color:#134e4a}h2{font-size:14px;margin:16px 0 6px;color:#0f766e;border-bottom:1px solid #cbd5e1;padding-bottom:3px}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:5px 7px;border-bottom:1px solid #e2e8f0;text-align:left}th{background:#f0fdfa;color:#134e4a}
.bar{height:7px;background:#e2e8f0;border-radius:4px;min-width:70px}.bar i{display:block;height:7px;background:#0f766e;border-radius:4px}
.kpi{display:flex;gap:8px;margin:10px 0}.kpi div{flex:1;background:#f0fdfa;border-radius:8px;padding:8px;text-align:center}.kpi b{display:block;font-size:20px;color:#0f766e}.kpi span{font-size:10.5px;color:#475569}
.pill{display:inline-block;background:#ccfbf1;color:#0f766e;padding:2px 8px;border-radius:9px;font-size:11px;font-weight:700;margin:2px}.warn{background:#fee2e2;color:#b91c1c}
.cm{border:1px solid #94a3b8;border-radius:6px;min-height:34mm;padding:8px;font-size:12px;background:repeating-linear-gradient(#fff 0 22px,#e2e8f0 22px 23px)}
.sig{display:flex;gap:30px;margin-top:14px;font-size:11px;color:#475569}.sig div{flex:1;border-top:1px solid #64748b;padding-top:3px}
.ft{position:absolute;left:15mm;right:15mm;bottom:9mm;font-size:10px;color:#64748b;display:flex;justify-content:space-between}
.tools{position:sticky;top:0;background:#0f766e;color:#fff;padding:8px 14px;display:flex;gap:10px;align-items:center;font-size:13px}.tools button{background:#fff;color:#0f766e;border:0;border-radius:8px;padding:7px 12px;font-weight:700;cursor:pointer}
@media print{body{background:#fff}.page{margin:0;padding:0;box-shadow:none;width:auto;min-height:0}.tools{display:none}.level-block,.comment-block{break-inside:avoid}.ft{position:static;margin-top:3mm}thead{display:table-header-group}tr{break-inside:avoid}}
@page{size:A4;margin:10mm 15mm}`;
const head = (title, sub) => `<div class="hd"><div><div class="logo">MUFA <span>English</span></div><div class="sub">Learn English with Reham</div></div><div class="sub" style="text-align:right">${esc(title)}<br>${esc(sub)}</div></div>`;
const shell = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><div class="tools no-print"><b>${esc(title)}</b><button onclick="window.print()">Print / Save as PDF</button><span style="opacity:.85">Tip: you can type in the teacher comment box before printing.</span></div>${body}</body></html>`;

export async function GET(req, { params }) {
  const { id } = await params;
  try {
    const auth = await requireUser();
    if (!auth) return new Response('Please sign in first.', { status: 401 });
    const g = auth.db.groups.find((x) => x.id === id);
    if (!g) return new Response('Group not found.', { status: 404 });
    if (g.creatorId !== auth.user.id) return new Response('Only the team manager can open these reports.', { status: 403 });
    const sp = new URL(req.url).searchParams;
    const memberId = sp.get('member') || 'all';
    const lv = LEVELS.includes(sp.get('level')) ? sp.get('level') : 'all';
    const levels = lv === 'all' ? LEVELS : [lv];
    const date = new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    const FT = (t) => `<div class="ft"><span>MUFA English — confidential: for the teacher and the family only</span><span>${esc(t)}</span></div>`;

    if (memberId === 'all') {
      // Team report: one row per member, same style.
      const rows = g.members.map((uid) => {
        const u = auth.db.users.find((x) => x.id === uid); const p = auth.db.progress[uid] || {};
        const st = levels.map((l) => studentStats(p, l));
        let done = 0, tot = 0, sum = 0, n = 0;
        st.forEach((s) => Object.values(s).forEach((x) => { done += x.done; tot += x.total; if (x.avg !== null) { sum += x.avg * x.done; n += x.done; } }));
        const certs = (p.certificates || []).map((c) => c.level).filter((l) => levels.includes(l));
        return { name: u?.name || 'Member', done, tot, avg: n ? Math.round(sum / n) : null, xp: p.xp || 0, streak: p.streak || 0, certs, last: (p.lastActive || '').slice(0, 10) };
      });
      const active = rows.filter((r) => r.done > 0).length;
      const allAvg = rows.filter((r) => r.avg !== null);
      const tAvg = allAvg.length ? Math.round(allAvg.reduce((a, b) => a + b.avg, 0) / allAvg.length) : null;
      const body = `<div class="page">${head('Team report', `${g.name} · ${lv === 'all' ? 'All levels' : 'Level ' + lv} · ${date}`)}
<h1>${esc(g.name)}: team progress</h1>
<div class="kpi"><div><b>${rows.length}</b><span>Students</span></div><div><b>${active}</b><span>Started learning</span></div><div><b>${tAvg ?? '—'}</b><span>Team average score</span></div><div><b>${rows.reduce((a, r) => a + r.xp, 0)}</b><span>Total XP</span></div></div>
<h2>Every student</h2><table><thead><tr><th>Student</th><th>Lessons</th><th>Average</th><th></th><th>XP</th><th>Streak</th><th>Certificates</th><th>Last active</th></tr></thead><tbody>
${rows.map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${r.done}/${r.tot}</td><td>${r.avg ?? '—'}</td><td>${bar(r.avg)}</td><td>${r.xp}</td><td>${r.streak}d</td><td>${esc(r.certs.join(', ') || '—')}</td><td>${esc(r.last || '—')}</td></tr>`).join('')}</tbody></table>
<h2>Needs attention</h2><p style="font-size:12px">${rows.filter((r) => r.done === 0 || (r.avg !== null && r.avg < 60)).map((r) => `<span class="pill warn">${esc(r.name)}${r.done === 0 ? ' (not started)' : ' (avg ' + r.avg + ')'}</span>`).join('') || 'Nobody right now. Well done, team!'}</p>
<section class="comment-block"><h2>Teacher comment</h2><div class="cm" contenteditable="true"></div><div class="sig"><div>Teacher / manager signature</div><div>Date</div></div></section>${FT('Team report · ' + date)}</div>`;
      return new Response(shell('Team report', body), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }

    if (!g.members.includes(memberId)) return new Response('That student is not in this group.', { status: 404 });
    const u = auth.db.users.find((x) => x.id === memberId); const p = auth.db.progress[memberId] || {};
    const name = u?.name || 'Student';
    const stats = levels.map((l) => ({ l, s: studentStats(p, l) }));
    // strengths / weaknesses across the chosen levels
    const bySkill = {};
    stats.forEach(({ s }) => Object.entries(s).forEach(([sk, x]) => { if (x.avg !== null) { (bySkill[sk] ||= []).push(x.avg); } }));
    const skAvg = Object.entries(bySkill).map(([sk, a]) => [sk, Math.round(a.reduce((x, y) => x + y, 0) / a.length)]).sort((a, b) => b[1] - a[1]);
    const strong = skAvg.filter((x) => x[1] >= 70).slice(0, 3);
    const weak = skAvg.filter((x) => x[1] < 70).slice(-3).reverse();
    let done = 0, tot = 0, sum = 0, n = 0;
    stats.forEach(({ s }) => Object.values(s).forEach((x) => { done += x.done; tot += x.total; if (x.avg !== null) { sum += x.avg * x.done; n += x.done; } }));
    const avg = n ? Math.round(sum / n) : null;
    const certs = (p.certificates || []).filter((c) => levels.includes(c.level));
    const ivs = (p.interviews || []).slice(0, 5);
    const levelBlocks = stats.map(({ l, s }) => `<section class="level-block"><h2>Level ${l}</h2><table><thead><tr><th>Skill</th><th>Lessons done</th><th>Average score</th><th style="width:30%"></th></tr></thead><tbody>${SKILLS.map((sk) => `<tr><td>${esc(sk)}</td><td>${s[sk].done} of ${s[sk].total}</td><td>${s[sk].avg ?? '—'}</td><td>${bar(s[sk].avg)}</td></tr>`).join('')}</tbody></table></section>`).join('');
    const body = `<div class="page">${head('Student report', `${lv === 'all' ? 'All levels' : 'Level ' + lv} · ${date}`)}
<h1>${esc(name)}</h1><div style="font-size:12px;color:#475569">Class: ${esc(g.name)} · Teacher / manager: ${esc(auth.user.name)}</div>
<div class="kpi"><div><b>${avg ?? '—'}</b><span>Average score</span></div><div><b>${done}/${tot}</b><span>Lessons done</span></div><div><b>${p.xp || 0}</b><span>XP points</span></div><div><b>${p.streak || 0}</b><span>Day streak</span></div></div>
${checksBlock(p)}
<h2>What ${esc(name.split(' ')[0])} does well</h2><p style="font-size:12px">${strong.map(([k, v]) => `<span class="pill">${esc(k)} ${v}</span>`).join('') || 'Not enough lessons yet to say.'}</p>
<h2>What to practise next</h2><p style="font-size:12px">${weak.map(([k, v]) => `<span class="pill warn">${esc(k)} ${v}</span>`).join('') || 'Nothing urgent. Keep going!'}${Object.keys(bySkill).length < SKILLS.length ? ' <span class="pill warn">Some skills not started</span>' : ''}</p>
${levelBlocks}
<h2>Certificates</h2><p style="font-size:12px">${certs.map((c) => `<span class="pill">Level ${esc(c.level)} · avg ${esc(c.avg)} · ${esc((c.at || '').slice(0, 10))}</span>`).join('') || 'No certificate yet for this selection.'}</p>
<h2>Interview practice</h2><p style="font-size:12px">May include typed answers. These are practice scores, not a spoken proficiency or hiring assessment.</p>${ivs.length ? `<table><tr><th>Date</th><th>Interview</th><th>Interview score</th><th>Quiz</th><th>Final</th></tr>${ivs.map((i) => `<tr><td>${esc((i.at || '').slice(0, 10))}</td><td>${esc(i.subject)}</td><td>${esc(i.overall)}</td><td>${i.quiz ? esc(i.quiz.pct) + '%' : '—'}</td><td>${i.final ?? '—'}</td></tr>`).join('')}</table>` : '<p style="font-size:12px">No interviews yet.</p>'}
<section class="comment-block"><h2>Teacher comment</h2><div class="cm" contenteditable="true"></div><div class="sig"><div>Teacher signature</div><div>Parent signature</div><div>Date</div></div></section>${FT(name + ' · ' + date)}</div>`;
    return new Response(shell('Report: ' + name, body), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  } catch (e) { if (isStorageError(e)) return new Response('Storage error', { status: 503 }); return new Response('Server error', { status: 500 }); }
}
