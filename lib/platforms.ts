// Modrinth and CurseForge lookups: a creator's totals and top projects, and one project with its latest versions.
// Every answer is kept in memory for CACHE_MS.
import { shared } from "./store";

const UA = "creatorstats/2.0 (open-source stats page)";
export const CACHE_MS = 10 * 60 * 1000;
export const TOP_N = 5; // projects listed per platform on the page (the Discord embed shows the top 3)
export const VERSIONS_N = 5;
const cfKey = () => process.env.CF_API_KEY || ""; // from console.curseforge.com (put in .env): enables CurseForge star counts

export type Platform = "mr" | "cf";
export const OTHER: Record<Platform, Platform> = { mr: "cf", cf: "mr" };
export const LABEL: Record<Platform, string> = { mr: "Modrinth", cf: "CurseForge" };

export type ProjectRow = {
  name: string; url: string; ref: string; page: string; pageQ?: string;
  icon: string | null; downloads: number; stars: number | null;
};
export type CreatorSide =
  | { found: false; error?: string }
  | {
      found: true; username: string; avatar: string | null; profile: string; total: number; stars: number | null;
      count: number; all: { name: string; ref: string }[]; top: ProjectRow[]; starLabel: string; partial?: boolean; error?: undefined;
    };
export type Version = {
  name: string; number?: string; downloads: number; date: string; mc: string; loaders: string[]; type: string; url: string | null;
};
export type ProjectSide =
  | { found: false; error?: string }
  | {
      found: true; platform: Platform; id: string; name: string; icon: string | null; url: string; summary: string;
      author: string | null; downloads: number; stars: number | null; starLabel: string; versionCount: number; versions: Version[]; error?: undefined;
    };
export type Stats = { mr: CreatorSide; cf: CreatorSide; total: number; stars: number | null };
export type Pair = Record<Platform, ProjectSide>;

// The name as the creator spells it on Modrinth (else CurseForge), whatever case it was typed in.
export const displayName = (s: Stats, typed: string) => (s.mr.found ? s.mr.username : s.cf.found ? s.cf.username : typed);

const cache = shared("platformCache", () => new Map<string, { t: number; v: unknown }>());
export async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.v as T;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  return v;
}

async function getJSON(url: string, headers: Record<string, string> = {}, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...headers }, cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${new URL(url).host} responded ${r.status}`);
  return r.json();
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (x: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n]); }
  }));
  return out;
}

// Sum of star counts across all projects; null when the platform gave us none (e.g. CurseForge without an API key).
const sumStars = (list: { stars: number | null }[]) => list.some(p => p.stars != null) ? list.reduce((s, p) => s + (p.stars || 0), 0) : null;

// ---------- Modrinth ----------
// Modrinth lists every project a user is a team member of. Only the ones they own count: their own projects
// (they are the team's owner) and projects of an organization they own. Teams and organizations are fetched in
// batches; if that fails, every listed project counts, as before.
const ids = (xs: string[]) => encodeURIComponent(JSON.stringify(xs));
async function batches<T>(list: string[], url: (q: string) => string): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < list.length; i += 100) out.push(...((await getJSON(url(ids(list.slice(i, i + 100))))) || []));
  return out;
}
async function ownedByUser(userId: string, projects: { team: string; organization?: string | null }[]) {
  const teamIds = [...new Set(projects.filter(p => !p.organization).map(p => p.team))];
  const orgIds = [...new Set(projects.filter(p => p.organization).map(p => p.organization as string))];
  const [teams, orgs] = await Promise.all([
    batches<{ team_id: string; is_owner?: boolean; user: { id: string } }[]>(teamIds, q => `https://api.modrinth.com/v3/teams?ids=${q}`),
    batches<{ id: string; members?: { is_owner?: boolean; user: { id: string } }[] }>(orgIds, q => `https://api.modrinth.com/v3/organizations?ids=${q}`),
  ]);
  const ownedTeams = new Set(teams.map(t => t.find(m => m.is_owner)).filter(m => m?.user.id === userId).map(m => m.team_id));
  const ownedOrgs = new Set(orgs.filter(o => o.members?.some(m => m.is_owner && m.user.id === userId)).map(o => o.id));
  return (p: { team: string; organization?: string | null }) => (p.organization ? ownedOrgs.has(p.organization) : ownedTeams.has(p.team));
}

async function modrinth(username: string): Promise<CreatorSide> {
  const enc = encodeURIComponent(username);
  const user = await getJSON(`https://api.modrinth.com/v2/user/${enc}`);
  if (!user) return { found: false };
  let projects = (await getJSON(`https://api.modrinth.com/v2/user/${enc}/projects`)) || [];
  const owns = await ownedByUser(user.id, projects).catch(() => null);
  if (owns) projects = projects.filter(owns);
  const list: ProjectRow[] = projects.map(p => ({
    name: p.title, url: `https://modrinth.com/${p.project_type}/${p.slug}`,
    ref: p.slug, page: `/p/mr/${encodeURIComponent(p.slug)}`, icon: p.icon_url, downloads: p.downloads, stars: p.followers,
  }));
  return {
    found: true, username: user.username, avatar: user.avatar_url, profile: `https://modrinth.com/user/${user.username}`,
    total: list.reduce((s, p) => s + p.downloads, 0), stars: sumStars(list), count: list.length,
    all: list.map(p => ({ name: p.name, ref: p.ref })), // every project, for cross-platform matching
    top: list.sort((a, b) => b.downloads - a.downloads).slice(0, TOP_N), starLabel: "followers",
  };
}

// ---------- CurseForge ----------
// Username -> project IDs via CFWidget (CurseForge's official API has no username lookup).
// Stats via the official API when CF_API_KEY is set (one batch call, includes stars),
// otherwise per-project via CFWidget (downloads only).
async function curseforge(username: string): Promise<CreatorSide> {
  const author = await getJSON(`https://api.cfwidget.com/author/search/${encodeURIComponent(username)}`).catch(() => null);
  if (!author || author.error || !author.id) return { found: false };
  const projectIds: number[] = (author.projects || []).map(p => p.id);
  const key = cfKey();
  // CFWidget lists every project the member worked on. Only the ones they own count: the owner is the first
  // author on CurseForge.
  const own = (first: { id?: number; username?: string; name?: string } | undefined) =>
    !first || first.id === author.id || (first.username || first.name || "").toLowerCase() === String(author.username).toLowerCase();
  let list: ProjectRow[] = [];
  let total = projectIds.length;
  if (key && projectIds.length) {
    const res = await getJSON("https://api.curseforge.com/v1/mods", { "x-api-key": key, "Content-Type": "application/json" },
      { method: "POST", body: JSON.stringify({ modIds: projectIds }) });
    const mods = res?.data || [];
    const owned = mods.filter(m => own(m.authors?.[0]));
    total -= mods.length - owned.length;
    list = owned.map(m => ({
      name: m.name, url: m.links?.websiteUrl, icon: m.logo?.thumbnailUrl, ref: String(m.id), page: `/p/cf/${m.id}`,
      downloads: m.downloadCount, stars: m.favoriteCount ?? null, // thumbsUpCount is always 0; favoriteCount is the star shown on the site
    }));
  } else {
    const rows = await mapLimit(projectIds, 8, id => getJSON(`https://api.cfwidget.com/${id}`).catch(() => null));
    const notOwned = rows.filter(r => r && !r.error && !own(r.members?.[0])).length;
    total -= notOwned;
    list = rows.filter(r => r && !r.error && r.downloads && own(r.members?.[0])).map(r => ({
      name: r.title, url: r.urls?.curseforge, icon: r.thumbnail, ref: String(r.id), page: `/p/cf/${r.id}`,
      downloads: r.downloads.total, stars: null,
    }));
  }
  const top = list.sort((a, b) => b.downloads - a.downloads).slice(0, TOP_N);
  return {
    found: true, username: author.username, avatar: null,
    profile: `https://www.curseforge.com/members/${encodeURIComponent(author.username.toLowerCase())}/projects`,
    total: list.reduce((s, p) => s + (p.downloads || 0), 0), stars: sumStars(list), count: list.length,
    all: list.map(p => ({ name: p.name, ref: p.ref })), top, starLabel: "stars", partial: list.length < total,
  };
}

// ---------- single project: totals + the latest versions/files ----------
const NOT_LOADER = /^(server|client|java\b)/i;
const span = (list: string[]) => list.length ? (list.length > 1 ? `${list[0]} – ${list[list.length - 1]}` : list[0]) : "";
const cfSplit = (vs: string[]) => ({ mc: span(vs.filter(v => /^\d/.test(v))), loaders: vs.filter(v => !/^\d/.test(v) && !NOT_LOADER.test(v)) });
const CF_TYPES = ["", "release", "beta", "alpha"];

async function mrProject(ref: string): Promise<ProjectSide> {
  const p = await getJSON(`https://api.modrinth.com/v2/project/${encodeURIComponent(ref)}`);
  if (!p) return { found: false };
  const [vs, members] = await Promise.all([
    getJSON(`https://api.modrinth.com/v2/project/${p.id}/version`).then(v => v || []),
    getJSON(`https://api.modrinth.com/v2/project/${p.id}/members`).catch(() => null),
  ]);
  const owner = members?.find(m => m.role === "Owner") || members?.[0];
  const base = `https://modrinth.com/${p.project_type}/${p.slug}`;
  vs.sort((a, b) => b.date_published.localeCompare(a.date_published));
  return {
    found: true, platform: "mr", id: p.slug, name: p.title, icon: p.icon_url, url: base, summary: p.description,
    author: owner?.user?.username || null, downloads: p.downloads, stars: p.followers, starLabel: "followers",
    versionCount: vs.length,
    versions: vs.slice(0, VERSIONS_N).map(v => ({
      name: v.name || v.version_number, number: v.version_number, downloads: v.downloads, date: v.date_published,
      mc: span(v.game_versions || []), loaders: (v.loaders || []).map(l => l[0].toUpperCase() + l.slice(1)),
      type: v.version_type, url: `${base}/version/${v.id}`,
    })),
  };
}

// The official CurseForge API (and CFWidget) report per-file downloads far below what curseforge.com shows,
// so the version list comes from the endpoint the website's own Files tab uses. It is undocumented, so any
// failure (or an unexpected shape) falls back to the official numbers.
async function cfSiteFiles(id: string) {
  try {
    const j = await getJSON(`https://www.curseforge.com/api/v1/mods/${id}/files?pageIndex=0&pageSize=${VERSIONS_N}&sort=dateCreated&sortDescending=true&removeAlphas=false`,
      {}, { signal: AbortSignal.timeout(6000) });
    if (!Array.isArray(j?.data) || !j.data.length || typeof j.data[0].totalDownloads !== "number") return null;
    return { count: j.pagination?.totalCount ?? j.data.length, files: j.data };
  } catch { return null; }
}

async function cfProject(id: string): Promise<ProjectSide> {
  if (!/^\d+$/.test(id)) return { found: false };
  const [p, site] = await Promise.all([cfProjectBase(id), cfSiteFiles(id)]);
  if (p.found && site) {
    p.versionCount = site.count;
    p.versions = site.files.map(x => ({
      name: x.displayName || x.fileName, downloads: x.totalDownloads, date: x.dateCreated,
      ...cfSplit(x.gameVersions || []), type: CF_TYPES[x.releaseType] || "release", url: p.url ? `${p.url}/files/${x.id}` : null,
    }));
  }
  return p;
}

async function cfProjectBase(id: string): Promise<ProjectSide> {
  const key = cfKey();
  if (key) {
    const h = { "x-api-key": key };
    const [m, f] = await Promise.all([
      getJSON(`https://api.curseforge.com/v1/mods/${id}`, h),
      getJSON(`https://api.curseforge.com/v1/mods/${id}/files?pageSize=${VERSIONS_N}`, h), // newest first
    ]);
    if (!m?.data) return { found: false };
    const d = m.data, web = d.links?.websiteUrl;
    return {
      found: true, platform: "cf", id: String(d.id), name: d.name, icon: d.logo?.thumbnailUrl, url: web, summary: d.summary,
      author: d.authors?.[0]?.name || null, downloads: d.downloadCount, stars: d.favoriteCount ?? null, starLabel: "stars",
      versionCount: f?.pagination?.totalCount ?? f?.data?.length ?? 0,
      versions: (f?.data || []).map(x => ({
        name: x.displayName || x.fileName, downloads: x.downloadCount, date: x.fileDate,
        ...cfSplit(x.gameVersions || []), type: CF_TYPES[x.releaseType] || "release", url: web ? `${web}/files/${x.id}` : null,
      })),
    };
  }
  // No API key: CFWidget has the project and its file list (no star count).
  const w = await getJSON(`https://api.cfwidget.com/${id}`).catch(() => null);
  if (!w || w.error || !w.title) return { found: false };
  const files = (w.files || []).sort((a, b) => String(b.uploaded_at).localeCompare(String(a.uploaded_at)));
  return {
    found: true, platform: "cf", id: String(w.id), name: w.title, icon: w.thumbnail, url: w.urls?.curseforge, summary: w.summary,
    author: w.members?.find(m => /owner/i.test(m.title))?.username || w.members?.[0]?.username || null,
    downloads: w.downloads?.total, stars: null, starLabel: "stars", versionCount: files.length,
    versions: files.slice(0, VERSIONS_N).map(x => ({
      name: x.display || x.name, downloads: x.downloads, date: x.uploaded_at, ...cfSplit(x.versions || []), type: x.type, url: x.url,
    })),
  };
}

const project = (platform: Platform, ref: string) =>
  cached(`p:${platform}:${ref.toLowerCase()}`, () => platform === "mr" ? mrProject(ref) : cfProject(ref));
const mrUser = (name: string) => cached("mr:" + name.toLowerCase(), () => modrinth(name)).catch(e => ({ found: false as const, error: e.message }));
const cfUser = (name: string) => cached("cf:" + name.toLowerCase(), () => curseforge(name)).catch(e => ({ found: false as const, error: e.message }));

// The same project on both platforms is matched by name, ignoring case, spaces and punctuation.
const normName = (s: string) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const findSame = (list: { name: string; ref: string }[] | undefined, name: string) => (list || []).find(p => normName(p.name) === normName(name))?.ref || null;

// Loads a project plus its twin on the other platform. otherRef: a known ref, "none" to skip,
// or undefined to look it up among the author's projects there (same username).
export async function projectPair(platform: Platform, ref: string, otherRef?: string): Promise<Pair> {
  const p = await project(platform, ref);
  const other = OTHER[platform];
  const out = { [platform]: p, [other]: { found: false } } as Pair;
  if (!p.found) return out;
  if (otherRef === undefined && p.author) {
    const u = await (other === "mr" ? mrUser(p.author) : cfUser(p.author));
    otherRef = u.found ? findSame(u.all, p.name) : null;
  }
  if (otherRef && otherRef !== "none") out[other] = await project(other, otherRef).catch(e => ({ found: false as const, error: e.message }));
  return out;
}

export async function stats(mrName: string, cfName: string): Promise<Stats> {
  const [mr, cf] = await Promise.all([mrUser(mrName), cfUser(cfName)]);
  // Project links on the author page carry the twin's ref so the project page shows both columns,
  // and the profile they were opened from, so the project page links back to that same profile.
  const from = `&from=${encodeURIComponent(mrName)}${cfName && cfName !== mrName ? `&fcf=${encodeURIComponent(cfName)}` : ""}`;
  for (const [d, o, k] of [[mr, cf, "cf"], [cf, mr, "mr"]] as const)
    if (d.found) for (const p of d.top) p.pageQ = `${p.page}?${k}=${encodeURIComponent((o.found && findSame(o.all, p.name)) || "none")}${from}`;
  const stars = (mr.found ? mr.stars : null) == null && (cf.found ? cf.stars : null) == null ? null
    : ((mr.found && mr.stars) || 0) + ((cf.found && cf.stars) || 0);
  return { mr, cf, total: ((mr.found && mr.total) || 0) + ((cf.found && cf.total) || 0), stars };
}
