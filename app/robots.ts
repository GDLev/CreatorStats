// /robots.txt: the API, MCP server and the owner's page are off limits. Card images (/og/, /banner.png) and badges
// stay open: X only shows a card whose image robots.txt lets it fetch.
import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/mcp", "/views", "/admin"] },
    sitemap: `${await origin()}/sitemap.xml`,
  };
}
