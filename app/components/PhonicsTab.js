'use client';
import { useState, useMemo, useEffect } from 'react';
import { SOUNDS, GROUPS, COURSE_VIDEO, soundName } from '../data/phonics44';
import { mouthSvg } from '../lib/mouthSvg';
import { stopSpeak } from '../lib/speech';
import { audioUrl, varietyOrDefault } from '../lib/variety';
import { useLessonAudio } from '../lib/useLessonAudio';
import QuickCheck from './QuickCheck';
import SpeakPractice from './SpeakPractice';
import VideoPlayer from './VideoPlayer';
import VideoAdminControls from './VideoAdminControls';
import WordPatterns from './WordPatterns';
import { phonicsQuiz } from '../data/quickChecks';

// These RP sound examples or diagrams can conflict with common US pronunciations.
const RP_ONLY = new Set(['ɒ','ɑː','ɔː','ɜː','əʊ','ɪə','eə','ʊə','t']);
const KIND = { own: 'Video for this sound', pair: 'Video that compares this sound with another', set: 'Video that covers this sound in a group' };

export default function PhonicsTab({ user, progress, refresh }) {
  const isAdmin = user?.role === 'admin';
  // Admin video overrides (public read): { "sound:<sym>": { removed } | { youtubeId } }
  const [overrides, setOverrides] = useState({});
  useEffect(() => {
    let on = true;
    fetch('/api/video-overrides').then((r) => r.json()).then((d) => { if (on) setOverrides(d.overrides || {}); }).catch(() => {});
    return () => { on = false; };
  }, []);
  const spAvg = (pre, words) => { const v = words.map((w) => progress?.speak?.[pre + w]).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : undefined; };
  const checks = (progress && progress.checks) || {};
  const [sel, setSel] = useState(null);
  const [filter, setFilter] = useState('all');
  const [zoom, setZoom] = useState(false);
  const [mode, setMode] = useState('sounds');
  const list = SOUNDS.filter((s) => filter === 'all' || s.group === filter);
  const cur = sel ? SOUNDS.find((s) => s.sym === sel) : null;
  const svg = useMemo(() => (cur ? mouthSvg(cur.mouth) : ''), [cur]);
  const wordsAudio = useLessonAudio(sel);
  const american = varietyOrDefault() === 'american';

  if (cur) {
    const i = SOUNDS.indexOf(cur);
    const rpOnly = american && RP_ONLY.has(cur.sym);
    const v = cur.video || COURSE_VIDEO;
    // Admin override for this sound: a replacement video, or removed (hidden).
    const videoKey = 'sound:' + cur.sym;
    const ov = overrides[videoKey];
    const removed = !!ov?.removed;
    const effId = ov?.youtubeId || v.id;
    return (
      <div>
        {zoom && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(8,20,32,.92)', overflow: 'auto' }} onClick={() => setZoom(false)}>
            <div style={{ position: 'sticky', top: 0, left: 0, padding: 10 }}><button className="btn btn-sm">✕ Close</button></div>
            <div style={{ width: 720, maxWidth: 'none', margin: '0 auto 30px', background: '#f7f9fc', borderRadius: 12, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: svg.replace(/width="530" height="400"/, 'style="width:720px;height:auto;display:block"') }} />
          </div>
        )}
        <button className="btn ghost btn-sm" onClick={() => { wordsAudio.stop(); stopSpeak(); setSel(null); }}>← All 44 sounds</button>
        <div className="card" style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 44, fontWeight: 800, fontFamily: 'Georgia,serif', color: 'var(--ink)' }}>/{cur.sym}/</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>“{soundName(cur.sym)[0]}”</div>
              <div className="muted" style={{ fontSize: 12 }}>{soundName(cur.sym)[1]}</div>
              <div style={{ fontWeight: 800 }}>{GROUPS.find((g) => g.id === cur.group).name.replace(/s$/, '')} · {cur.voiced ? 'voiced' : 'voiceless'}</div>
              <div className="muted" style={{ fontSize: 13 }}>{cur.voiced ? 'Your throat vibrates.' : 'No vibration in your throat.'}</div>
            </div>
          </div>
          <div role="button" tabIndex={0} aria-label="Enlarge diagram" onClick={() => setZoom(true)} style={{ margin: '10px -6px 4px', cursor: 'zoom-in' }} dangerouslySetInnerHTML={{ __html: svg.replace(/width="530" height="400"/, 'style="width:100%;height:auto;display:block"') }} />
          <button className="btn ghost btn-sm" onClick={() => setZoom(true)}>🔍 Tap to enlarge the diagram</button>
          {cur.mouth.end && <p className="muted" style={{ fontSize: 12.5, margin: '2px 0 8px' }}>The dashed yellow line shows where the tongue glides to.</p>}
          {rpOnly && <p className="notice" role="status">This is a British RP sound lesson. The examples can sound different in American English. Switch to British English for the model audio and practice for this sound.</p>}
          <h3 style={{ margin: '10px 0 4px' }}>How to say it</h3>
          <p style={{ margin: 0 }}>{cur.how}</p>
          <h3 style={{ margin: '12px 0 4px' }}>Practice words</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {cur.words.map((w) => <span key={w} className="pill" style={{ background: 'var(--tint)', border: '1px solid var(--tealline)', borderRadius: 999, padding: '6px 14px', fontWeight: 700 }}>{w}</span>)}
            <button disabled={rpOnly} className="btn btn-sm" onClick={() => { stopSpeak(); wordsAudio.play('words', audioUrl('phonics-audio', `sound-${i + 1}.mp3`)); }}>{wordsAudio.label('words', '🔊 Hear the words')}</button>
            <audio ref={wordsAudio.audio} preload="none" />
          </div>
          {wordsAudio.error && <p className="error" role="alert">{wordsAudio.error}</p>}
          <div className="notice" style={{ marginTop: 12 }}><b>Common mistake:</b> {cur.mistake}</div>
          {!removed && <h3 style={{ margin: '12px 0 4px' }}>Watch a video</h3>}
          {!removed && <VideoPlayer id={effId} label={ov?.youtubeId ? 'Admin video' : v.label} by={ov?.youtubeId ? 'Replaced by the app admin' : (cur.video ? KIND[v.kind] : 'Full course')} />}
          {isAdmin && <VideoAdminControls videoKey={videoKey} override={ov} hasVideo={!removed} onSaved={setOverrides} />}
          {!rpOnly && <SpeakPractice key={'sp' + cur.sym} kind="phonics" audioKey={`sound-${i + 1}`} id={cur.sym} title={`Sound /${cur.sym}/`} words={cur.words} tip={cur.mistake} best={spAvg('phonics:' + cur.sym + ':', cur.words)} refresh={refresh} />}
          {!rpOnly && <QuickCheck key={cur.sym} kind="phonics" audioKey={`sound-${i + 1}`} id={cur.sym} title={`Sound /${cur.sym}/`} quiz={phonicsQuiz(cur.sym)} best={checks['phonics:' + cur.sym]} onSaved={() => refresh && refresh()} />}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button className="btn ghost" style={{ flex: 1 }} disabled={i === 0} aria-label={i === 0 ? 'Previous sound' : `Previous sound: ${SOUNDS[i - 1].sym}`} onClick={() => { wordsAudio.stop(); stopSpeak(); setSel(SOUNDS[i - 1].sym); }}>{i === 0 ? '← Previous sound' : `← /${SOUNDS[i - 1].sym}/`}</button>
          <button className="btn" style={{ flex: 1 }} disabled={i === SOUNDS.length - 1} aria-label={i === SOUNDS.length - 1 ? 'Next sound' : `Next sound: ${SOUNDS[i + 1].sym}`} onClick={() => { wordsAudio.stop(); stopSpeak(); setSel(SOUNDS[i + 1].sym); }}>{i === SOUNDS.length - 1 ? 'Next sound →' : `/${SOUNDS[i + 1].sym}/ →`}</button>
        </div>
      </div>
    );
  }
  const modeBar = (
    <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
      <button className={'btn btn-sm' + (mode === 'sounds' ? '' : ' ghost')} style={{ flex: 1 }} onClick={() => setMode('sounds')}>🔤 44 sounds</button>
      <button className={'btn btn-sm' + (mode === 'patterns' ? '' : ' ghost')} style={{ flex: 1 }} onClick={() => setMode('patterns')}>🧩 Word patterns</button>
    </div>
  );
  if (mode === 'patterns') return (<div>{modeBar}<WordPatterns checks={checks} refresh={refresh} speakBest={progress?.speak || {}} /></div>);
  return (
    <div>
      {modeBar}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>🔤 The 44 sounds of English</h2>
        <p className="muted" style={{ marginTop: 0 }}>{Object.keys(checks).filter((k) => k.startsWith('phonics:')).length} of 44 quick checks done. Tap a sound to see how your mouth and tongue move, hear practice words, and watch a video. Sound charts are based on British English (RP). Some sound lessons need British mode. Third-party videos keep their original voices.</p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[{ id: 'all', name: 'All 44' }, ...GROUPS].map((g) => (
            <button key={g.id} className={'btn btn-sm' + (filter === g.id ? '' : ' ghost')} onClick={() => setFilter(g.id)}>{g.name}</button>
          ))}
        </div>
      </div>
      {GROUPS.filter((g) => filter === 'all' || g.id === filter).map((g) => (
        <div key={g.id} className="card" style={{ marginTop: 10 }}>
          <h3 style={{ marginTop: 0 }}>{g.name} <span className="muted" style={{ fontWeight: 500 }}>({g.n})</span></h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(68px,1fr))', gap: 8 }}>
            {SOUNDS.filter((s) => s.group === g.id).map((s) => (
              <button key={s.sym} onClick={() => setSel(s.sym)} style={{ minHeight: 78, borderRadius: 14, border: '2px solid ' + (s.voiced ? '#14b8a6' : 'var(--warnink)'), background: s.voiced ? 'var(--tint)' : 'var(--warnbg)', fontFamily: 'Georgia,serif', fontSize: 24, fontWeight: 800, color: 'var(--ink)' }} aria-label={`Sound ${s.sym}`}>
                /{s.sym}/{typeof checks['phonics:' + s.sym] === 'number' && <span style={{ fontSize: 12, color: checks['phonics:' + s.sym] >= 70 ? 'var(--okink)' : 'var(--warnink)' }}> ✓</span>}
                <div style={{ fontFamily: 'Arial,sans-serif', fontSize: 11, fontWeight: 700, color: 'var(--accent)', lineHeight: 1.1 }}>{soundName(s.sym)[0]}</div>
                <div style={{ fontFamily: 'inherit', fontSize: 11, fontWeight: 600, color: 'var(--muted)' }}>{s.words[0]}</div>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="muted" style={{ fontSize: 12.5 }}>Teal = voiced (throat vibrates). Amber = voiceless.</p>
    </div>
  );
}
