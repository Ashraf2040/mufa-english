'use client';
import { useState, useEffect } from 'react';
import { VLEVELS, groupsFor, wordCount } from '../data/vocabulary/index';
import { speak, unlockSpeech, stopSpeak } from '../lib/speech';

// Vocabulary study surface: word groups per level with Arabic translation,
// a clear meaning, and an example in context. Study only — no scores, no XP,
// kept separate from tests and checks. "Known" marks live in localStorage.

const KNOWN_KEY = 'mufa-vocab-known';
// A moved card keeps its browser-local mark. An explicit new mark wins.
const MOVED_KNOWN_KEYS = [
  ['B2:Business & work:company', 'A1:Around town:company'],
  ['B2:Business & work:customer', 'A1:Around town:customer'],
  ['B2:Business & work:manager', 'A2:Jobs:manager'],
  ['C1:Arts & literature:novel', 'A2:Hobbies & free time:novel'],
  ['C1:Professional life:deadline', 'B2:Business & work:deadline'],
  ['C1:Global issues:crisis', 'B2:Society & issues:crisis'],
  ['C1:Academic & abstract:implication', 'B2:Education & research:implication'],
];

// Inline SVG speaker (crisp on every device, no emoji-font dependency).
function SpeakerIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"></polygon>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
    </svg>
  );
}

function loadKnown() {
  try {
    const known = JSON.parse(window.localStorage.getItem(KNOWN_KEY) || '{}');
    if (!known || typeof known !== 'object' || Array.isArray(known)) return {};
    for (const [oldKey, newKey] of MOVED_KNOWN_KEYS) {
      if (!Object.hasOwn(known, newKey) && Object.hasOwn(known, oldKey)) known[newKey] = known[oldKey];
    }
    return known;
  } catch { return {}; }
}
function saveKnown(k) {
  try { window.localStorage.setItem(KNOWN_KEY, JSON.stringify(k)); } catch (e) {}
}

function HearBtn({ text, small }) {
  return (
    <button
      className="btn btn-sm ghost"
      style={{ padding: small ? '2px 8px' : undefined, fontSize: small ? 12 : undefined }}
      onClick={() => { unlockSpeech(); speak(text, undefined, { caption: '' }); }}
      aria-label={`Hear: ${text}`}
    ><SpeakerIcon /></button>
  );
}

function Practice({ group, known, toggleKnown, onClose }) {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const word = group.words[i];
  useEffect(() => () => stopSpeak(), []);
  const next = (knew) => {
    if (knew !== null) toggleKnown(group.topic, word.w, knew);
    setShow(false);
    if (i < group.words.length - 1) setI(i + 1);
  };
  return (
    <div style={{ border: '2px solid #14b8a6', borderRadius: 16, padding: 12, background: 'var(--tint)', marginTop: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b>Practice — {group.topic}</b>
        <span className="muted" style={{ fontSize: 12.5 }}>{i + 1} / {group.words.length}</span>
      </div>
      <div style={{ textAlign: 'center', margin: '14px 0' }}>
        <div style={{ fontSize: 26, fontWeight: 800 }}>{word.w} <HearBtn text={word.w} small /></div>
        {show ? (
          <div style={{ marginTop: 10, fontSize: 14.5 }}>
            <div dir="rtl" style={{ fontSize: 18, fontWeight: 800 }}>{word.ar}</div>
            <div className="muted" style={{ marginTop: 4 }}>{word.m}</div>
            <div style={{ marginTop: 8, background: 'var(--card)', borderRadius: 10, padding: '8px 10px' }}>
              {word.ex} <HearBtn text={word.ex} small />
            </div>
          </div>
        ) : (
          <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => setShow(true)}>Show meaning</button>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {show ? (
          <>
            <button className="btn block" style={{ flex: 1 }} onClick={() => next(true)}>✓ I knew it</button>
            <button className="btn ghost block" style={{ flex: 1 }} onClick={() => next(false)}>↻ Still learning</button>
          </>
        ) : (
          <button className="btn ghost block" style={{ flex: 1 }} onClick={() => next(null)}>Skip →</button>
        )}
      </div>
      {i === group.words.length - 1 && show && (
        <button className="btn coral block" style={{ marginTop: 8 }} onClick={onClose}>Finish group</button>
      )}
      <button className="btn ghost btn-sm" style={{ marginTop: 8 }} onClick={onClose}>Close practice</button>
    </div>
  );
}

export default function VocabTab({ user, progress, initialLevel }) {
  const [lv, setLv] = useState(initialLevel || progress?.placement?.level || 'A1');
  useEffect(() => { if (!initialLevel && progress?.placement?.level) setLv(progress.placement.level); }, [progress?.placement?.at]);
  const [known, setKnown] = useState({});
  useEffect(() => { setKnown(loadKnown()); }, []);
  const [practiceTopic, setPracticeTopic] = useState(null);
  const groups = groupsFor(lv);
  const total = wordCount(lv);
  const knownCount = groups.reduce((n, g) => n + g.words.filter((w) => known[`${lv}:${g.topic}:${w.w}`]).length, 0);
  const toggleKnown = (topic, w, val) => {
    const k = { ...known, [`${lv}:${topic}:${w}`]: val };
    setKnown(k); saveKnown(k);
  };
  return (
    <div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>📖 Vocabulary</h2>
        <p className="muted" style={{ marginTop: 0 }}>Word groups for your level — every word with its Arabic translation, a clear meaning, and an example you can hear. Study here; tests stay in Learn.</p>
        <div style={{ display: 'flex', gap: 6 }}>
          {VLEVELS.map((l) => (<button key={l} className={'btn btn-sm' + (lv === l ? '' : ' ghost')} style={{ flex: 1 }} onClick={() => { setLv(l); setPracticeTopic(null); }}>{l}</button>))}
        </div>
        <div className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>{lv} · {groups.length} groups · {total} words · <b style={{ color: 'var(--accent)' }}>{knownCount} known</b></div>
        <div style={{ height: 6, borderRadius: 6, background: 'var(--track)', marginTop: 4 }}><div style={{ width: `${total ? (knownCount / total) * 100 : 0}%`, height: '100%', background: '#14b8a6', borderRadius: 6 }} /></div>
      </div>
      {groups.map((g) => {
        const gKnown = g.words.filter((w) => known[`${lv}:${g.topic}:${w.w}`]).length;
        return (
          <div key={g.topic} className="card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ fontWeight: 800 }}>{g.topic} <span className="muted" style={{ fontWeight: 600, fontSize: 12.5 }}>· {gKnown}/{g.words.length} known</span></div>
              <button className="btn btn-sm" onClick={() => { stopSpeak(); setPracticeTopic(practiceTopic === g.topic ? null : g.topic); }}>{practiceTopic === g.topic ? 'Close practice' : '▶ Practice'}</button>
            </div>
            {practiceTopic === g.topic && (
              <Practice group={g} known={known} toggleKnown={toggleKnown} onClose={() => setPracticeTopic(null)} />
            )}
            {/* Word list stays hidden while practice is active, so the answers are not visible before the reveal. */}
            {practiceTopic !== g.topic && (
            <div style={{ marginTop: 8 }}>
              {g.words.map((w) => {
                const isKnown = !!known[`${lv}:${g.topic}:${w.w}`];
                return (
                  <div key={w.w} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: 15.5 }}>
                        {w.w} {isKnown && <span title="You know this word" style={{ color: 'var(--okink)', fontSize: 12 }}>✓</span>}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span dir="rtl" style={{ fontWeight: 700, fontSize: 15 }}>{w.ar}</span>
                        <HearBtn text={w.w} small />
                      </span>
                    </div>
                    <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{w.m}</div>
                    <div style={{ fontSize: 13.5, marginTop: 4, background: 'var(--tint)', borderRadius: 8, padding: '6px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span>{w.ex}</span>
                      <HearBtn text={w.ex} small />
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
