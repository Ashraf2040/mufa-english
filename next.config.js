/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
