'use client';
import { useState } from 'react';
import { api } from '../lib/api';
import { youtubeId } from '../lib/youtube';

// Small admin-only controls under a Sounds / Grammar video. Admins only:
// the parent renders this only when user.role === 'admin'.
//   - Replace video: paste a YouTube link (watch, Shorts or youtu.be) —
//     e.g. the admin's own filming, uploaded to YouTube (unlisted if
//     they like). Only the video ID is stored.
//   - Remove video: hides it for everyone until restored.
//   - Restore original: deletes the override; the built-in video returns.
// onSaved receives the full updated overrides map from the server.
export default function VideoAdminControls({ videoKey, override, hasVideo, onSaved }) {
  const [mode, setMode] = useState('idle');
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function act(action, body) {
    setErr('');
    setBusy(true);
    try {
      const data = await api('/api/admin/video-overrides', { method: 'POST', body: JSON.stringify({ key: videoKey, action, ...(body || {}) }) });
      if (onSaved) onSaved(data.overrides || {});
      setMode('idle');
      setUrl('');
    } catch (e) {
      setErr(e.message || 'Could not save. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function saveReplace() {
    if (!youtubeId(url)) {
      setErr('Paste a YouTube link (watch, Shorts or youtu.be).');
      return;
    }
    act('replace', { url: url.trim() });
  }

  return (
    <div style={{ marginTop: 8, padding: '8px 10px', border: '1px dashed var(--tealline)', borderRadius: 10, background: 'var(--tint)' }}>
      <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>Admin — video controls</div>
      {override?.removed && <div style={{ fontSize: 13, marginTop: 4 }}>This video was removed by {override.by || 'an admin'}. It is hidden for everyone.</div>}
      {override?.youtubeId && <div style={{ fontSize: 13, marginTop: 4 }}>This video was replaced by {override.by || 'an admin'}. The original returns if you restore it.</div>}
      {mode === 'replace' ? (
        <div style={{ marginTop: 6 }}>
          <input
            className="input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a YouTube link…"
            inputMode="url"
            autoFocus
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" disabled={busy} onClick={saveReplace}>{busy ? 'Saving…' : 'Save video'}</button>
            <button className="btn ghost btn-sm" disabled={busy} onClick={() => { setMode('idle'); setUrl(''); setErr(''); }}>Cancel</button>
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Tip: upload your own filming to YouTube first (Unlisted keeps it off search), then paste the link here.</div>
        </div>
      ) : mode === 'confirmRemove' ? (
        <div style={{ marginTop: 6 }}>
          <div style={{ fontSize: 13 }}>Remove this video? It will be hidden for everyone until you restore it.</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" disabled={busy} onClick={() => act('remove')}>{busy ? 'Removing…' : 'Yes, remove it'}</button>
            <button className="btn ghost btn-sm" disabled={busy} onClick={() => setMode('idle')}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
          {override ? (
            <>
              <button className="btn btn-sm" disabled={busy} onClick={() => act('restore')}>{busy ? 'Restoring…' : 'Restore original'}</button>
              <button className="btn ghost btn-sm" disabled={busy} onClick={() => setMode('replace')}>Replace with another video</button>
              <button className="btn ghost btn-sm" disabled={busy} onClick={() => setMode('confirmRemove')}>Remove video</button>
            </>
          ) : (
            <>
              <button className="btn btn-sm" disabled={busy} onClick={() => setMode('replace')}>{hasVideo ? 'Replace video' : 'Add video'}</button>
              {hasVideo && <button className="btn ghost btn-sm" disabled={busy} onClick={() => setMode('confirmRemove')}>Remove video</button>}
            </>
          )}
        </div>
      )}
      {err && <div className="error" style={{ marginTop: 6 }}>{err}</div>}
    </div>
  );
}
