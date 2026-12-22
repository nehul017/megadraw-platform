import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiProxyTarget = process.env.API_PROXY_TARGET ?? "http://localhost:5010";

const nextConfig: NextConfig = {
  // Member and admin pages are request-scoped (cookies + uncached API data).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  devIndicators: false,
  poweredByHeader: false,
  // Friendly addresses for routes that already live elsewhere. The API links to the originals.
  async redirects() {
    return [
      { source: "/register", destination: "/signup", permanent: false },
      { source: "/draw-room/:path*", destination: "/draws/:path*", permanent: false },
      { source: "/wallet/:path*", destination: "/dashboard/wallet/:path*", permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiProxyTarget}/api/v1/:path*`,
      },
    ];
  },
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
