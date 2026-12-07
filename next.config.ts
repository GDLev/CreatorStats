import type { NextConfig } from "next";
import type { Redirect } from "next/dist/lib/load-custom-routes";

const config: NextConfig = {
  poweredByHeader: false,
  // Native image libraries for the Discord / OpenGraph cards (lib/og-card.js): loaded from node_modules, not bundled.
  serverExternalPackages: ["@resvg/resvg-js", "sharp"],
  async redirects(): Promise<Redirect[]> {
    return [
      { source: "/favicon.ico", destination: "/icon.svg", statusCode: 301 },
      { source: "/docs", destination: "/docs/api", permanent: false },
    ];
  },
};

export default config;
