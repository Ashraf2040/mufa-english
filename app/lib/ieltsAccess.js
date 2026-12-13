// Server-side authorization uses the existing MUFA session, not an allowlist.
export function canUseIeltsAi(user) {
  return typeof user?.id === 'string' && user.id.length > 0;
}

export const ieltsNoStore = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Vary': 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export const ieltsWorkerPolicy = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'none'; object-src 'none'";
