import type { NextConfig } from "next";

// Public read/submit API is consumed cross-origin by the community website (browser).
// Allow CORS on /api/v1/public/* only — the token-gated /admin/* stays browser-inaccessible.
// Public, no-credential endpoints, so "*" is safe; override with PUBLIC_CORS_ORIGIN if you want to pin it.
const CORS_ORIGIN = process.env.PUBLIC_CORS_ORIGIN || "*";

const nextConfig: NextConfig = {
  experimental: {
    // Admin media uploads go through a Server Action; raise the body limit so
    // image files up to ~8 MB are accepted (kept in sync with src/lib/admin/upload.ts).
    serverActions: { bodySizeLimit: "8mb" },
  },
  async headers() {
    return [
      {
        source: "/api/v1/public/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: CORS_ORIGIN },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
          { key: "Access-Control-Max-Age", value: "86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
