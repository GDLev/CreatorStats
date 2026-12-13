// /sitemap.xml: only the home page. Profiles, projects, comparisons and docs are all noindex.
import type { MetadataRoute } from "next";
import { origin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: `${await origin()}/`, changeFrequency: "weekly", priority: 1 }];
}
