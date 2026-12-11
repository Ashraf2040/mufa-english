// Live Call Room — direct room page.
// Invite links (Copy invite link, Share on WhatsApp, "Start as host") all
// point here: /live/CODE?host=1&name=...&video=1 (host) or
// /live/CODE?name=... (guest). Previously this route did not exist, so every
// invite link 404'd. The room itself is the shared RealCallRoom component
// (PeerJS mesh); this page only reads the code + search params and renders it.
import { Suspense } from 'react';
import RoomClient from './RoomClient';

export const metadata = {
  title: 'Live Call Room — MUFA English',
  description: 'A real audio/video call with friends in MUFA English.',
};

export default async function LiveRoomPage({ params, searchParams }) {
  const route = await params;
  const query = await searchParams;
  const code = String(route?.code || '').toUpperCase();
  const name = String(query?.name || '').trim();
  const isHost = query?.host === '1';
  const video = query?.video !== '0';
  const coach = query?.coach === '1';
  return (
    <main className="main" style={{ maxWidth: 860, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 4px 4px' }}>
        <a href="/" style={{ textDecoration: 'none', fontWeight: 900, fontSize: 20, color: '#0f766e' }}>MUFA English</a>
        <span className="muted" style={{ marginLeft: 'auto' }}><a href="/">← Back to Home</a></span>
      </header>
      <Suspense fallback={<div className="card"><p className="muted">Loading the call room…</p></div>}>
        <RoomClient code={code} initialName={name} isHost={isHost} video={video} coach={coach} />
      </Suspense>
    </main>
  );
}
