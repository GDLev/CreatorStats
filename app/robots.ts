// /robots.txt: pages may be indexed; the API, MCP server, images, badges and the owner's page may not.
import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/mcp", "/og/", "/badge/", "/views", "/admin"] },
    sitemap: `${await origin()}/sitemap.xml`,
  };
}
