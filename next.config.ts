import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Admin media uploads go through a Server Action; raise the body limit so
    // image files up to ~8 MB are accepted (kept in sync with src/lib/admin/upload.ts).
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
