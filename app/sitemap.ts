// /sitemap.xml: only the pages meant for search engines: the home page plus the profile of every creator someone has looked up and who exists on
// Modrinth or CurseForge with at least one download, most looked-up first. Names that aren't plain usernames (typos, pasted URLs) are left out.
import type { MetadataRoute } from "next";
import { profilePath } from "@/lib/paths";
import { origin } from "@/lib/site";
import { allUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

const NAME = /^[\w.-]{1,64}$/;
const MAX_PROFILES = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const o = await origin();
  const pages: MetadataRoute.Sitemap = [
    { url: `${o}/`, changeFrequency: "weekly", priority: 1 },
  ];
  const profiles = allUsers()
    .filter(u => (u.modrinth || u.curseforge) && (u.downloads ?? 0) > 0 && NAME.test(u.name) && (!u.cf || NAME.test(u.cf)))
    .sort((a, b) => b.checks - a.checks)
    .slice(0, MAX_PROFILES)
    .map(u => ({ url: `${o}${profilePath(u.name, u.cf)}`, lastModified: u.last || u.first, changeFrequency: "daily" as const, priority: 0.7 }));
  return [...pages, ...profiles];
}
