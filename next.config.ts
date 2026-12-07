import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Page-to-page animations use React's <ViewTransition> (see app/layout.tsx and app/transitions.css).
  experimental: { viewTransition: true },
  // Native image libraries for the Discord / OpenGraph cards (lib/og-card.js): loaded from node_modules, not bundled.
  serverExternalPackages: ["@resvg/resvg-js", "sharp"],
  async redirects() {
    return [
      { source: "/favicon.ico", destination: "/icon.svg", statusCode: 301 },
      { source: "/docs", destination: "/docs/api", permanent: false },
    ];
  },
};

export default config;
