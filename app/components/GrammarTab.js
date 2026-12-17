'use client';
import { useState, useEffect, useRef } from 'react';
import { GLEVELS, rulesFor, topicsFor } from '../data/grammar/index';
import { getQuiz } from '../data/quickChecks';
import { speak, unlockSpeech } from '../lib/speech';
import QuickCheck from './QuickCheck';
import VideoPlayer from './VideoPlayer';
import VideoAdminControls from './VideoAdminControls';

const box = (bg, title, body) => (<div style={{ marginTop: 6, background: bg, borderRadius: 10, padding: '8px 10px' }}><b>{title}</b><br />{body}</div>);

export default function GrammarTab({ user, progress, refresh }) {
  const isAdmin = user?.role === 'admin';
  // Admin video overrides (public read): { "grammar:<ruleId>": { removed } | { youtubeId } }
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    let on = true;
    fetch('/api/video-overrides').then((r) => r.json()).then((d) => { if (on) setOverrides(d.overrides || {}); }).catch(() => {});
    return () => { on = false; };
  }, []);
  const checks = (progress && progress.checks) || {};
  const [lv, setLv] = useState(progress?.placement?.level || 'A1');
  useEffect(() => { if (progress?.placement?.level) setLv(progress.placement.level); }, [progress?.placement?.at]);
  const [open, setOpen] = useState(null);
  const openCard = useRef(null);
  useEffect(() => {
    if (!open) return;
    // Wait until the previous panel has collapsed and the new card is in place.
    const frame = requestAnimationFrame(() => {
      openCard.current?.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const rules = rulesFor(lv);
  const done = rules.filter((r) => typeof checks['grammar:' + r.id] === 'number').length;
  const avg = done ? Math.round(rules.filter((r) => typeof checks['grammar:' + r.id] === 'number').reduce((a, r) => a + checks['grammar:' + r.id], 0) / done) : null;
  return (
    <div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>📘 Grammar</h2>
        <p className="muted" style={{ marginTop: 0 }}>Every rule for your level, with an example, a real-life example, a video and a quick check. Follows the CEFR levels A1 to C1.</p>
        <div style={{ display: 'flex', gap: 6 }}>
          {GLEVELS.map((l) => (<button key={l} className={'btn btn-sm' + (lv === l ? '' : ' ghost')} style={{ flex: 1 }} onClick={() => { setLv(l); setOpen(null); }}>{l}</button>))}
        </div>
        <div className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>{lv} · {rules.length} rules · <b style={{ color: 'var(--accent)' }}>{done} checked</b>{avg !== null ? ` · average ${avg}%` : ''}</div>
        <div style={{ height: 6, borderRadius: 6, background: 'var(--track)', marginTop: 4 }}><div style={{ width: `${rules.length ? (done / rules.length) * 100 : 0}%`, height: '100%', background: '#14b8a6', borderRadius: 6 }} /></div>
      </div>
      {!rules.length && <div className="notice" style={{ marginTop: 10 }}>The {lv} rules are being added. Start with the levels that are ready.</div>}
      {topicsFor(lv).map((t) => (
        <div key={t.topic}>
          <div style={{ fontWeight: 800, margin: '14px 4px 2px', color: 'var(--ink)' }}>{t.topic}</div>
          {t.rules.map((r) => {
            const isOpen = open === r.id; const b = checks['grammar:' + r.id];
            // Admin override for this rule: a replacement video, or removed (hidden).
            const vKey = 'grammar:' + r.id;
            const ov = overrides[vKey];
            const removed = !!ov?.removed;
            const effId = removed ? null : (ov?.youtubeId || r.video?.id);
            return (
              <div key={r.id} ref={isOpen ? openCard : null} className="card" style={{ margin: '8px 0', padding: '12px 14px', scrollMarginTop: 12 }}>
                <button type="button" aria-expanded={isOpen} aria-controls={`grammar-rule-${r.id}`} onClick={() => setOpen((current) => current === r.id ? null : r.id)} style={{ display: 'flex', justifyContent: 'space-between', width: '100%', textAlign: 'left', background: 'none', border: 0, fontWeight: 800, color: 'var(--ink)', fontSize: 15, minHeight: 36 }}>
                  <span>{r.title}</span><span>{typeof b === 'number' ? <span style={{ color: b >= 70 ? 'var(--okink)' : 'var(--warnink)', marginRight: 8 }}>{b}% ✓</span> : null}{isOpen ? '▾' : '▸'}</span>
                </button>
                <div id={`grammar-rule-${r.id}`} hidden={!isOpen} style={{ fontSize: 14 }}>
                  {isOpen && <>
                    {box('var(--tint)', 'Rule', r.rule)}
                    {box('var(--tint)', 'Example', r.example)}
                    {box('var(--warnbg)', 'Real life', r.real)}
                    {box('var(--badbg)', 'Common mistake', <span>✗ <s>{r.wrong}</s><br />✓ <b>{r.right}</b></span>)}
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <button className="btn btn-sm" onClick={() => { unlockSpeech(); speak(`${r.example} ... ${r.real.replace(/^[^:]*: /, '')}`.replace(/"/g, '')); }}>🔊 Hear examples</button>
                    </div>
                    {!removed && (effId ? <VideoPlayer id={effId} label={ov?.youtubeId ? 'Admin video' : r.video.label} by={ov?.youtubeId ? 'Replaced by the app admin' : `${r.video.by} · ${r.video.kind === 'own' ? 'about this rule' : 'covers this rule with other points'}`} /> : <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>No verified video for this rule yet.</div>)}
                    {isAdmin && <VideoAdminControls videoKey={vKey} override={ov} hasVideo={!!effId} onSaved={setOverrides} />}
                    <QuickCheck key={r.id} kind="grammar" id={r.id} title={r.title} quiz={getQuiz('grammar', r.id)} best={b} onSaved={() => refresh && refresh()} />
                  </>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
