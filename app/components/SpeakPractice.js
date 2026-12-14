'use client';
import { useState, useRef } from 'react';
import { getRecognizer, srSupported, stopSpeak } from '../lib/speech';
import { useLessonAudio, stopLessonAudio } from '../lib/useLessonAudio';
import { scoreHeard, letterMarks } from '../lib/speakScore';
import { audioUrl } from '../lib/variety';

// Say-it practice: recognition-based and approximate. The server re-scores what the browser heard.
export default function SpeakPractice({ kind, id, title, words, tip, best, refresh, audioKey }) {
  const [res, setRes] = useState({}); // word -> {heard, score, marks, alts}
  const [live, setLive] = useState(null);
  const [msg, setMsg] = useState('');
  const recRef = useRef(null);
  const supported = srSupported();
  const wordAudio = useLessonAudio(audioKey);
  const hear = (i) => { stopSpeak(); wordAudio.play(i, audioUrl('phonics-audio', `${audioKey}-${i + 1}.mp3`)); };
  const listen = (w) => {
    setMsg(''); stopLessonAudio(); stopSpeak();
    const r = getRecognizer();
    if (!r) { setMsg('This browser cannot listen. Try Chrome on Android or on a computer.'); return; }
    r.maxAlternatives = 5; recRef.current = r; setLive(w);
    let got = false;
    r.onresult = async (e) => {
      got = true;
      const recognition = Array.from(e.results[0] || []);
      const alts = recognition.map(a => a.transcript).filter(t => /[a-z]/i.test(t || ''));
      const confidence = recognition[0]?.confidence;
      if (!alts.length || (confidence > 0 && confidence < 0.35)) {
        setRes(o => ({ ...o, [w]: { heard: recognition[0]?.transcript, score: null } }));
        return;
      }
      const local = scoreHeard(w, alts);
      setRes((o) => ({ ...o, [w]: { transcript: alts[0], heard: local.heard || alts[0] || '', score: local.score, marks: letterMarks(w, local.heard || alts[0] || ''), saving: true } }));
      try {
        const rr = await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'speak', level: null, skill: 'Speaking', score: 0, detail: { kind, id, word: w, heard: alts, title } }) });
        const d = await rr.json(); if (!rr.ok) throw new Error(d.message || 'Not saved');
        setRes((o) => ({ ...o, [w]: { ...o[w], score: d.score, saving: false, saved: true, bestWord: d.best } }));
        if (refresh) refresh();
      } catch (er) { setRes((o) => ({ ...o, [w]: { ...o[w], saving: false, err: 'Could not save this score.' } })); }
    };
    r.onerror = (e) => { setLive(null); setMsg(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it in your browser settings and try again.' : e.error === 'no-speech' ? 'I did not hear anything. Tap the mic and speak a little louder.' : 'Listening failed (' + (e.error || 'unknown') + '). Try again.'); };
    r.onend = () => { setLive(null); if (!got) setMsg((m) => m || 'I did not hear a word. Try again.'); };
    try { r.start(); } catch (er) { setLive(null); setMsg('Could not start the microphone.'); }
  };
  const shown = Object.values(res).filter((x) => typeof x.score === 'number');
  return (
    <div style={{ marginTop: 12, border: '2px solid var(--warnink)', borderRadius: 16, padding: 12, background: 'var(--warnbg)' }}>
      <h3 style={{ margin: '0 0 4px' }}>🎤 Say it {typeof best === 'number' && <span className="muted" style={{ fontWeight: 600, fontSize: 13 }}>· best transcript match {best}%</span>}</h3>
      <p className="muted" style={{ margin: '0 0 8px', fontSize: 12.5 }}>Tap the mic and say the word. The app uses your browser&apos;s speech recognition. The transcript match compares the recognized text with the example word. It does not measure how you pronounced it.</p>
      {!supported && <div className="notice" style={{ margin: '0 0 8px' }}>This browser cannot listen to you (iPhone Safari often cannot). You can still tap &quot;Hear it&quot; and say the words out loud. For a score, use Chrome on Android or on a computer.</div>}
      <audio ref={wordAudio.audio} preload="none" />
      {wordAudio.error && <p className="error" role="alert">{wordAudio.error}</p>}
      {words.map((w, i) => {
        const r = res[w];
        return (
          <div key={w} style={{ background: 'var(--card)', border: '1px solid var(--warnline)', borderRadius: 12, padding: '8px 10px', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 800, flex: 1 }}>{w}</span>
              <button className="btn btn-sm ghost" onClick={() => hear(i)}>{wordAudio.label(i, '🔊 Hear it')}</button>
              <button className="btn btn-sm" disabled={!supported || live !== null} onClick={() => listen(w)} aria-label={'Say ' + w}>{live === w ? '… listening' : '🎤'}</button>
            </div>
            {r?.score === null && <p role="status" className="small">Could not assess.{r.heard && <> Recognized words: “{r.heard}”.</>} Try again or listen to the example and repeat it.</p>}
            {r && r.score !== null && (
              <div style={{ marginTop: 6 }}>
                <div>Recognized words: <b>{r.transcript}</b></div>
                <div>Closest match: <b style={{ color: r.score >= 90 ? 'var(--okink)' : 'var(--warnink)' }}>{r.heard || '(nothing clear)'}</b> · Transcript match <b>{r.score}</b>{r.saving ? ' · saving…' : r.saved ? ' · saved' : ''}</div>
                <div style={{ display: 'flex', gap: 4, margin: '6px 0' }}>{r.marks.map((m, i) => (<span key={i} style={{ width: 28, height: 34, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, background: m.ok ? 'var(--okbg)' : 'var(--badbg)', color: m.ok ? 'var(--okink)' : 'var(--badink)' }}>{m.c}</span>))}</div>
                {r.score < 100 && <div style={{ fontSize: 13, background: 'var(--badbg)', borderRadius: 8, padding: '6px 8px' }}>{r.score >= 90 ? 'Very close.' : 'Red letters differ from the recognized text.'} {tip}</div>}
                {r.score === 100 && <div style={{ fontSize: 13, color: 'var(--okink)' }}>The recognized text matches the target.</div>}
                {r.err && <div style={{ fontSize: 12, color: 'var(--badink)' }}>{r.err}</div>}
              </div>
            )}
          </div>
        );
      })}
      {msg && <p style={{ color: 'var(--badink)', margin: '4px 0' }}>{msg}</p>}
      {shown.length > 0 && <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>This session: {Math.round(shown.reduce((a, b) => a + b.score, 0) / shown.length)} average over {shown.length} word{shown.length > 1 ? 's' : ''}.</p>}
    </div>
  );
}
