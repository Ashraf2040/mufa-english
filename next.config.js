/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }],
      },
    ];
  },
  async rewrites() {
    return [
      // The Ms. Carter GLB is served by /api/model (reassembled from its
      // 24 static parts) because the single 2.1 MB file cannot be
      // uploaded through the available deploy tooling in one piece.
      { source: '/models/ms-carter.glb', destination: '/api/model' },
      // Same for the Reham GLB (14 parts, ~1.1 MB): served by
      // /api/model-reham. Carter's delivery is untouched.
      { source: '/models/reham.glb', destination: '/api/model-reham' },
    ];
  },
};
module.exports = nextConfig;
