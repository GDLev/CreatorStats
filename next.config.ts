import type { NextConfig } from "next";
import type { Redirect } from "next/dist/lib/load-custom-routes";

const config: NextConfig = {
  poweredByHeader: false,
  // /u/GDLev/ and /api/v1/ answer directly, as before, instead of redirecting to the address without the slash.
  skipTrailingSlashRedirect: true,
  // proxy.ts must see the RSC header to leave client-side navigations alone (see there).
  skipProxyUrlNormalize: true,
  // Native image libraries for the Discord / OpenGraph cards (lib/og-card.js): loaded from node_modules, not bundled.
  serverExternalPackages: ["@resvg/resvg-js", "sharp"],
  async redirects(): Promise<Redirect[]> {
    return [
      { source: "/favicon.ico", destination: "/icon.svg", statusCode: 301 },
      { source: "/docs", destination: "/docs/api", statusCode: 302 },
    ];
  },
  async headers() {
    return [{ source: "/icon.svg", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }];
  },
};

export default config;
