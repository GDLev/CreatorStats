// What the JSON API (/api/v1) and the MCP server (/mcp) answer. Both read through one in-memory cache: an answer
// is kept for an hour, an answer where Modrinth or CurseForge could not be reached for a minute.
import { shared } from "./store";
import { stats, projectPair, type CreatorSide, type ProjectSide, type Platform, LABEL, displayName } from "./platforms";
import { recordUser } from "./users";

export const API_TTL = 60 * 60 * 1000;
const ERROR_TTL = 60 * 1000;
const API_MAX = 5000; // entries; the oldest are dropped first
const NAME_MAX = 64, REF_MAX = 80;
export { EXAMPLE_USER } from "./example";

const PLATFORMS: Record<string, Platform> = { modrinth: "mr", mr: "mr", curseforge: "cf", cf: "cf" };
const LONG: Record<Platform, string> = { mr: "modrinth", cf: "curseforge" };

type Payload = { status: number; body: Record<string, unknown>; transient?: boolean; s?: Awaited<ReturnType<typeof stats>> };
type Entry = { t: number; ttl: number; p: Promise<Payload>; v?: Payload };
type Hit = { v: Payload; t: number; ttl: number; hit: boolean };

// key -> entry. Requests that arrive while a lookup is running share it. Map order doubles as LRU order.
const cache = shared("apiCache", () => {
  const m = new Map<string, Entry>();
  setInterval(() => { const now = Date.now(); for (const [k, e] of m) if (now - e.t >= e.ttl) m.delete(k); }, 10 * 60 * 1000).unref();
  return m;
});

function cachedLookup(key: string, fn: () => Promise<Payload>): Promise<Hit> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < hit.ttl) {
    cache.delete(key); cache.set(key, hit);
    return hit.p.then(v => ({ v, t: hit.t, ttl: hit.ttl, hit: true }));
  }
  const e: Entry = { t: Date.now(), ttl: API_TTL, p: null };
  e.p = fn().then(v => { if (v.transient) e.ttl = ERROR_TTL; e.v = v; return v; });
  e.p.catch(() => { if (cache.get(key) === e) cache.delete(key); });
  cache.set(key, e);
  while (cache.size > API_MAX) cache.delete(cache.keys().next().value);
  return e.p.then(v => ({ v, t: e.t, ttl: e.ttl, hit: false }));
}

// The finished cached answer for a key, or null when there is none (yet). Never waits.
function peek(key: string): Hit | null {
  const e = cache.get(key);
  return e && e.v && Date.now() - e.t < e.ttl ? { v: e.v, t: e.t, ttl: e.ttl, hit: true } : null;
}

export type Answer = { status: number; body: Record<string, any>; hit?: boolean; maxAge?: number; age?: number };

const withCache = (r: Hit): Answer => {
  const expires = r.t + r.ttl;
  return {
    status: r.v.status, hit: r.hit, maxAge: Math.max(0, Math.round((expires - Date.now()) / 1000)), age: Math.round((Date.now() - r.t) / 1000),
    body: { ...r.v.body, cache: { cached_at: new Date(r.t).toISOString(), expires_at: new Date(expires).toISOString(), hit: r.hit } },
  };
};

// ---------- payloads ----------
const creatorSide = (d: CreatorSide) => d.found ? {
  found: true, username: d.username, profile_url: d.profile, avatar_url: d.avatar || null,
  downloads: d.total, stars: d.stars, star_label: d.starLabel, project_count: d.count,
  ...(d.partial ? { partial: true } : {}),
  top_projects: d.top.map(p => ({ name: p.name, id: p.ref, url: p.url, icon_url: p.icon || null, downloads: p.downloads, stars: p.stars })),
} : { found: false, ...(d.error ? { error: "unreachable" } : {}) };

const projectSide = (p: ProjectSide) => p.found ? {
  found: true, id: p.id, name: p.name, url: p.url, icon_url: p.icon || null, summary: p.summary || null, author: p.author,
  downloads: p.downloads, stars: p.stars, star_label: p.starLabel, version_count: p.versionCount,
  latest_versions: p.versions.map(v => ({
    name: v.name, downloads: v.downloads, date: v.date, minecraft: v.mc || null, loaders: v.loaders || [], type: v.type || "release", url: v.url || null,
  })),
} : { found: false, ...(p.error ? { error: "unreachable" } : {}) };

// -> status 200 / 404, or 502 when neither platform answered.
// record: false for the home-page preview, so half-typed names stay out of users.json.
export async function creator(username: unknown, cfName: unknown, { record = true } = {}): Promise<Answer> {
  const name = String(username || "").trim().slice(0, NAME_MAX);
  const cf = String(cfName || "").trim().slice(0, NAME_MAX) || name;
  if (!name) return { status: 400, body: { error: "username is required" } };
  const r = await cachedLookup(`c:${name.toLowerCase()}:${cf.toLowerCase()}`, async () => {
    const s = await stats(name, cf);
    const transient = !!(("error" in s.mr && s.mr.error) || ("error" in s.cf && s.cf.error));
    if (!s.mr.found && !s.cf.found) return {
      status: transient ? 502 : 404, transient, s,
      body: { error: transient ? "Modrinth and CurseForge could not be reached. Try again in a minute." : `No creator named "${name}" on Modrinth or CurseForge.` },
    };
    return {
      status: 200, transient, s,
      body: {
        username: displayName(s, name), curseforge_username: s.cf.found ? s.cf.username : cf, total_downloads: s.total, total_stars: s.stars,
        modrinth: creatorSide(s.mr), curseforge: creatorSide(s.cf),
        page_url: `/u/${encodeURIComponent(name)}${cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`,
      },
    };
  });
  if (r.v.s && record) recordUser(name, cf, r.v.s, "page");
  return withCache(r);
}

export async function project(platform: unknown, id: unknown, twin: unknown): Promise<Answer> {
  const pl = PLATFORMS[String(platform || "").toLowerCase()];
  const ref = String(id || "").trim().slice(0, REF_MAX);
  if (!pl) return { status: 400, body: { error: "platform must be modrinth or curseforge" } };
  if (!ref) return { status: 400, body: { error: "id is required" } };
  const twinRef = twin == null || twin === "" ? undefined : String(twin).trim().slice(0, REF_MAX) || undefined;
  const r = await cachedLookup(`p:${pl}:${ref.toLowerCase()}:${String(twinRef ?? "").toLowerCase()}`, async () => {
    const other: Platform = pl === "mr" ? "cf" : "mr";
    const pair = await projectPair(pl, ref, twinRef).catch(e => ({ [pl]: { found: false, error: e.message }, [other]: { found: false } }) as Record<Platform, ProjectSide>);
    const main = pair[pl];
    if (!main.found) return {
      status: main.error ? 502 : 404, transient: !!main.error,
      body: { error: main.error ? `${LABEL[pl]} could not be reached. Try again in a minute.` : `No ${LONG[pl]} project "${ref}".` },
    };
    const both = [pair.mr, pair.cf].filter(p => p.found), starred = both.filter(p => p.found && p.stars != null);
    return {
      status: 200, transient: !!(!pair[other].found && pair[other].error),
      body: {
        name: main.name,
        total_downloads: both.reduce((s, p) => s + ((p.found && p.downloads) || 0), 0),
        total_stars: starred.length ? starred.reduce((s, p) => s + ((p.found && p.stars) || 0), 0) : null,
        modrinth: projectSide(pair.mr), curseforge: projectSide(pair.cf),
        page_url: `/p/${pl}/${encodeURIComponent(main.id)}`,
      },
    };
  });
  return withCache(r);
}

// Cached creator answer if there is one, without waiting; otherwise starts the lookup and returns null.
export function peekCreator(username: string): Answer | null {
  const name = username.toLowerCase(), r = peek(`c:${name}:${name}`);
  if (r) return withCache(r);
  creator(username, "", { record: false }).catch(() => {});
  return null;
}
