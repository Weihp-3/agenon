import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output produces a minimal server bundle for Docker.
  output: "standalone",

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },

  // capjs-core pulls in esbuild's native binary; keep those out of Turbopack.
  serverExternalPackages: ["capjs-core", "esbuild", "javascript-obfuscator"],

  // The Laravel app served every request fresh: no full-route caching.
  // cacheComponents / partialPrefetching intentionally stay off.
  experimental: {
    // requireRole() calls forbidden() on a role mismatch; Next 16 gates that
    // API behind this flag and renders app/forbidden.tsx when it is on.
    authInterrupts: true,
  },
};

export default nextConfig;
