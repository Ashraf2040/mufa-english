'use client';
import { useEffect, useState } from 'react';

async function api(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}

export default function AdminClient({ adminName, adminId }) {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [announcements, setAnnouncements] = useState([]);
  const [reports, setReports] = useState([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [text, setText] = useState('');
  const [target, setTarget] = useState('all');
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const u = await api('/api/admin/users');
      setUsers(u.users || []); setTotal(u.total || 0);
      const a = await api('/api/admin/announcements');
      setAnnouncements(a.announcements || []);
      const r = await api('/api/admin/reports');
      setReports(r.reports || []);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function sendAnnouncement() {
    if (!text.trim()) { setErr('Write the announcement first.'); return; }
    setErr(''); setNote('');
    try {
      const d = await api('/api/admin/announcements', { method: 'POST', body: JSON.stringify({ text: text.trim(), target, userIds: selected }) });
      setNote(`Sent to ${target === 'all' ? 'all users' : `${d.announcements.length} user${d.announcements.length === 1 ? '' : 's'}`}. It will appear on their Home.`);
      setText(''); setSelected([]);
      const a = await api('/api/admin/announcements');
      setAnnouncements(a.announcements || []);
    } catch (e) { setErr(e.message); }
  }

  async function deleteUser(u) {
    if (!window.confirm(`Delete ${u.name} (${u.email})? Their progress and group memberships go too. This cannot be undone.`)) return;
    setErr(''); setNote('');
    try { await api(`/api/admin/users/${u.id}`, { method: 'DELETE' }); setNote(`Deleted ${u.name}.`); load(); }
    catch (e) { setErr(e.message); }
  }

  async function resolveReport(r, status) {
    try { await api('/api/admin/reports', { method: 'POST', body: JSON.stringify({ id: r.id, status }) }); load(); }
    catch (e) { setErr(e.message); }
  }

  const toggleSelect = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div>
      <div className="notice" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}>
        <b>Privacy limit:</b> as admin you can see account summaries and safety reports, and send announcements. You <b>cannot</b> read users&apos; private group chats or their passwords — passwords are hashed and never visible to anyone, including admins.
      </div>
      {err && <div className="error" role="alert">{err}</div>}
      {note && <div className="success">{note}</div>}
      {loading && <p className="muted">Loading…</p>}

      <div className="card">
        <h2>📣 Send an announcement</h2>
        <p className="muted">It appears as a banner on the user&apos;s Home. They can dismiss it. Nothing is sent by email.</p>
        <label>Message</label>
        <textarea className="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. New A2 lessons are live — try the new role-play!" maxLength={500} />
        <label>Send to</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '6px 0 10px' }}>
          <button className={`btn btn-sm ${target === 'all' ? '' : 'ghost'}`} onClick={() => setTarget('all')}>All users</button>
          <button className={`btn btn-sm ${target === 'selected' ? '' : 'ghost'}`} onClick={() => setTarget('selected')}>Selected users</button>
        </div>
        {target === 'selected' && (
          <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 12, padding: 8, marginBottom: 10 }}>
            {users.filter((u) => u.role !== 'admin').map((u) => (
              <label key={u.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400, padding: '4px 0' }}>
                <input type="checkbox" checked={selected.includes(u.id)} onChange={() => toggleSelect(u.id)} /> {u.name} — {u.email}
              </label>
            ))}
            {users.filter((u) => u.role !== 'admin').length === 0 && <p className="muted">No non-admin users yet.</p>}
          </div>
        )}
        <button className="btn" onClick={sendAnnouncement} disabled={!text.trim() || (target === 'selected' && selected.length === 0)}>Send announcement</button>
      </div>

      <div className="card">
        <h2>👥 All users ({total})</h2>
        <p className="muted">Level is the level with the most lessons completed. “Last active” is the last day they earned XP.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead><tr style={{ textAlign: 'left', borderBottom: '2px solid var(--line)' }}><th style={{ padding: '6px 8px' }}>Name</th><th style={{ padding: '6px 8px' }}>Email</th><th style={{ padding: '6px 8px' }}>Level</th><th style={{ padding: '6px 8px' }}>XP</th><th style={{ padding: '6px 8px' }}>Streak</th><th style={{ padding: '6px 8px' }}>Last active</th><th style={{ padding: '6px 8px' }}>Role</th><th style={{ padding: '6px 8px' }}></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '6px 8px' }}>{u.name}</td>
                  <td style={{ padding: '6px 8px' }}>{u.email}</td>
                  <td style={{ padding: '6px 8px' }}>{u.level}</td>
                  <td style={{ padding: '6px 8px' }}>{u.xp}</td>
                  <td style={{ padding: '6px 8px' }}>{u.streak}🔥</td>
                  <td style={{ padding: '6px 8px' }}>{u.lastActive || '—'}</td>
                  <td style={{ padding: '6px 8px' }}>{u.role === 'admin' ? '⭐ Admin' : 'User'}</td>
                  <td style={{ padding: '6px 8px' }}>{u.id !== adminId && <button className="btn danger btn-sm" onClick={() => deleteUser(u)}>Delete</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p className="muted">No users yet.</p>}
        </div>
      </div>

      <div className="card">
        <h2>🛡️ Group reports ({reports.filter((r) => r.status === 'open').length} open)</h2>
        <p className="muted">Reports from study groups. Each shows only the reported message snippet and the reason — not the full chat.</p>
        {reports.length === 0 && <p className="muted">No reports.</p>}
        {reports.map((r) => (
          <div key={r.id} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 10, marginBottom: 8 }}>
            <p style={{ margin: '0 0 4px' }}><b>{r.reporterName || 'Someone'}</b> reported <b>{r.targetName || 'a member'}</b> — {r.reason} <span className="small">({r.status}) • {r.at ? new Date(r.at).toLocaleDateString() : ''}</span></p>
            {r.messageText && <p className="muted" style={{ margin: '0 0 6px' }}>“{r.messageText}”</p>}
            {r.status === 'open'
              ? <button className="btn soft btn-sm" onClick={() => resolveReport(r, 'resolved')}>Mark resolved</button>
              : <button className="btn ghost btn-sm" onClick={() => resolveReport(r, 'open')}>Reopen</button>}
          </div>
        ))}
      </div>

      <div className="card">
        <h2>📬 Past announcements ({announcements.length})</h2>
        {announcements.length === 0 && <p className="muted">None sent yet.</p>}
        {announcements.slice(0, 10).map((a) => (
          <p key={a.id} className="muted" style={{ margin: '6px 0' }}>“{a.text}” <span className="small">— to {a.target === 'all' ? 'everyone' : a.target} • {a.at ? new Date(a.at).toLocaleDateString() : ''}</span></p>
        ))}
      </div>
      <p className="small">Signed in as admin: {adminName}. <a href="/">← Back to Home</a></p>
    </div>
  );
}
