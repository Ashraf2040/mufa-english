export default function Offline() {
  return (
    <main style={{ padding: '48px 24px', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ color: '#0f766e' }}>You are offline</h1>
      <p>MUFA English needs an internet connection for lessons, your account and progress.</p>
      <p>Please reconnect and try again.</p>
      <a href="/" style={{ color: '#0f766e', fontWeight: 700 }}>Try again</a>
    </main>
  );
}
