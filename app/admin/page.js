// Admin dashboard — visible only to accounts with role 'admin'.
// Anyone else (including signed-in non-admins) is sent back Home.
import { redirect } from 'next/navigation';
import { requireUser } from '../lib/auth';
import AdminClient from './AdminClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin — MUFA English', description: 'Admin dashboard: users, announcements and group reports.' };

export default async function AdminPage() {
  let auth = null;
  try { auth = await requireUser(); } catch (e) { auth = null; }
  if (!auth || auth.user.role !== 'admin') redirect('/');
  return (
    <main className="main" style={{ maxWidth: 860, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 4px 4px' }}>
        <a href="/" style={{ textDecoration: 'none', fontWeight: 900, fontSize: 20, color: '#0f766e' }}>MUFA English</a>
        <span className="muted" style={{ marginLeft: 'auto' }}><a href="/">← Back to Home</a></span>
      </header>
      <h1 style={{ fontSize: 22, margin: '10px 0 4px' }}>⭐ Admin dashboard</h1>
      <p className="muted">Signed in as {auth.user.name} ({auth.user.email}).</p>
      <AdminClient adminName={auth.user.name} adminId={auth.user.id} />
    </main>
  );
}
