'use client';
import { useState } from 'react';
import { PATTERNS, SYLLABLES, VOWELS } from '../data/wordPatterns';
import { getQuiz } from '../data/quickChecks';
import { stopSpeak } from '../lib/speech';
import { audioUrl, varietyOrDefault } from '../lib/variety';
import { useLessonAudio } from '../lib/useLessonAudio';
import QuickCheck from './QuickCheck';
import SpeakPractice from './SpeakPractice';

const chip = { background: 'var(--tint)', border: '1px solid var(--tealline)', borderRadius: 999, padding: '6px 14px', fontWeight: 700 };

export default function WordPatterns({ checks, refresh, speakBest = {} }) {
  const [sel, setSel] = useState(null);
  const best = (k) => checks[k];
  const wordsAudio = useLessonAudio(sel);
  const hear = () => { stopSpeak(); wordsAudio.play('words', audioUrl('phonics-audio', `pattern-${sel}.mp3`)); };
  if (sel) {
    const isV = sel === 'vowels';
    const p = isV ? null : PATTERNS.find((x) => x.id === sel);
    const american = varietyOrDefault() === 'american';
    const id = isV ? 'all' : p.id;
    return (
      <div>
        <button className="btn ghost btn-sm" onClick={() => { wordsAudio.stop(); stopSpeak(); setSel(null); }}>← Word patterns</button>
        <div className="card" style={{ marginTop: 10 }}>
          <audio ref={wordsAudio.audio} preload="none" />
          {american && <p className="small">The word recordings use American English. Some printed vowel symbols and pronunciation rules reflect British English.</p>}
          {wordsAudio.error && <p className="error" role="alert">{wordsAudio.error}</p>}
          {isV ? (
            <>
              <h2 style={{ marginTop: 0 }}>How vowels are pronounced</h2>
              <p>The five vowel letters a, e, i, o, u can say a <b>short</b> sound, a <b>long</b> sound (their name), or other sounds. The pattern of the word tells you which one.</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead><tr style={{ background: 'var(--tint)' }}><th style={{ textAlign: 'left', padding: 6 }}>Letter</th><th style={{ textAlign: 'left', padding: 6 }}>Short</th><th style={{ textAlign: 'left', padding: 6 }}>Long</th><th style={{ textAlign: 'left', padding: 6 }}>Also</th></tr></thead>
                  <tbody>{VOWELS.map((v) => (<tr key={v.letter} style={{ borderTop: '1px solid var(--track)' }}><td style={{ padding: 6, fontWeight: 800, fontSize: 20 }}>{v.letter}</td><td style={{ padding: 6 }}>{v.short[0]} {v.short[1]}</td><td style={{ padding: 6 }}>{v.long[0]} {v.long[1]}</td><td style={{ padding: 6 }}>{v.other[0]}</td></tr>))}</tbody>
                </table>
              </div>
              <h3>Two rules to remember</h3>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                <li><b>Closed syllable</b> (ends in a consonant): the vowel is short. cat, bed, sit, hot, cup.</li>
                <li><b>Open syllable or magic e</b>: the vowel is long. me, go, cake, bike, home, cute.</li>
              </ul>
              <p className="muted" style={{ fontSize: 13 }}>There are exceptions in English (for example "put", "love", "give"). Learn those as sight words.</p>
              <button className="btn btn-sm" onClick={hear}>{wordsAudio.label('words', '🔊 Hear short and long vowels')}</button>
            </>
          ) : (
            <>
              <div className="muted" style={{ fontSize: 12.5 }}>Level {p.level}</div>
              <h2 style={{ margin: '2px 0' }}>{p.name}</h2>
              <div style={{ fontFamily: 'Georgia,serif', fontSize: 24, fontWeight: 800, color: 'var(--ink)', margin: '4px 0 8px' }}>{p.shape}</div>
              <p style={{ marginTop: 0 }}>{p.what}</p>
              <h3 style={{ margin: '10px 0 4px' }}>How to decode</h3>
              <ol style={{ paddingLeft: 20, margin: 0 }}>{p.steps.map((s, i) => <li key={i} style={{ marginBottom: 3 }}>{s}</li>)}</ol>
              <h3 style={{ margin: '12px 0 4px' }}>Example words</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {p.words.map((w) => <span key={w} style={chip}>{w}</span>)}
                <button className="btn btn-sm" onClick={hear}>{wordsAudio.label('words', '🔊 Hear the words')}</button>
              </div>
              <div className="notice" style={{ marginTop: 12 }}><b>Remember:</b> {p.tip}</div>
            </>
          )}
          {!isV && <SpeakPractice key={'sp' + sel} kind="pattern" audioKey={`pattern-${p.id}`} id={p.id} title={p.name} words={p.words} tip={p.tip} best={(() => { const v = p.words.map((w) => speakBest['pattern:' + p.id + ':' + w]).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : undefined; })()} refresh={refresh} />}
          <QuickCheck key={sel} kind={isV ? 'vowels' : 'pattern'} id={id} title={isV ? 'How vowels are pronounced' : p.name} quiz={getQuiz(isV ? 'vowels' : 'pattern', id)} best={best((isV ? 'vowels:' : 'pattern:') + id)} onSaved={() => refresh && refresh()} />
        </div>
      </div>
    );
  }
  const levels = ['A1', 'A2', 'B1'];
  const done = PATTERNS.filter((p) => typeof checks['pattern:' + p.id] === 'number').length;
  return (
    <div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>🧩 Word patterns</h2>
        <p className="muted" style={{ marginTop: 0 }}>C means a consonant sound. V means a vowel sound. Learn the pattern and you can read new words. {done} of {PATTERNS.length} quick checks done.</p>
        <button className="btn block" onClick={() => setSel('vowels')}>How vowels are pronounced {typeof best('vowels:all') === 'number' ? ' ✓' : ''}</button>
      </div>
      {levels.map((lv) => (
        <div key={lv} className="card" style={{ marginTop: 10 }}>
          <h3 style={{ marginTop: 0 }}>Level {lv}</h3>
          {PATTERNS.filter((p) => p.level === lv).map((p) => (
            <button key={p.id} onClick={() => setSel(p.id)} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left', padding: '10px 12px', margin: '6px 0', borderRadius: 12, border: '2px solid var(--tealline)', background: 'var(--tint)', minHeight: 48 }}>
              <span><b>{p.name}</b><br /><span className="muted" style={{ fontSize: 12.5 }}>{p.shape} · {p.words.slice(0, 3).join(', ')}</span></span>
              <span style={{ color: 'var(--okink)', fontWeight: 800 }}>{typeof best('pattern:' + p.id) === 'number' ? best('pattern:' + p.id) + '% ✓' : '›'}</span>
            </button>
          ))}
        </div>
      ))}
      <div className="card" style={{ marginTop: 10 }}>
        <h3 style={{ marginTop: 0 }}>The 6 syllable types</h3>
        {SYLLABLES.map((s) => (<p key={s[0]} style={{ margin: '4px 0', fontSize: 14 }}><b>{s[0]}</b>: {s[1]}. <span className="muted">{s[2]}</span></p>))}
      </div>
    </div>
  );
}
