// Discord / OpenGraph cards: a creator's or a project's stats drawn as a 1200x630 PNG, or an animated WebP.
import { renderCard } from "./og-card.js";
import { cached, CACHE_MS, stats, projectPair, OTHER, type Pair, type Platform } from "./platforms";
import { shared } from "./store";

// Concurrent requests for the same card share one render.
const inflight = shared("ogInflight", () => new Map<string, Promise<Buffer>>());
function renderOnce(key: string, fn: () => Promise<Buffer>) {
  if (inflight.has(key)) return inflight.get(key);
  const p = cached(key, fn).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export const ogImage = (name: string, cf: string, animated: boolean, host: string) =>
  renderOnce(`og:${animated ? "webp" : "png"}:${name.toLowerCase()}:${cf.toLowerCase()}`,
    async () => renderCard(name, await stats(name, cf), host, { animated }));

// Project pair -> the data shape renderCard draws: version rows instead of project rows.
function projectCardData(pair: Pair) {
  const side = (p: Pair[Platform]) => p.found ? {
    found: true, total: p.downloads, stars: p.stars,
    top: p.versions.map(v => ({ name: v.name, downloads: v.downloads, stars: null, noIcon: true })),
  } : { found: false };
  const main = pair.mr.found ? pair.mr : pair.cf;
  const both = [pair.mr, pair.cf].filter(p => p.found), withStars = both.filter(p => p.found && p.stars != null);
  return {
    avatar: (main.found && main.icon) || null, mr: side(pair.mr), cf: side(pair.cf),
    total: both.reduce((s, p) => s + ((p.found && p.downloads) || 0), 0),
    stars: withStars.length ? withStars.reduce((s, p) => s + ((p.found && p.stars) || 0), 0) : null,
  };
}

// Project card. Throws with status 404 when there is no such project.
export const ogProjectImage = (platform: Platform, ref: string, otherRef: string | undefined, animated: boolean, host: string) =>
  renderOnce(`ogp:${animated ? "webp" : "png"}:${platform}:${ref.toLowerCase()}:${String(otherRef).toLowerCase()}`, async () => {
    const pair = await projectPair(platform, ref, otherRef);
    const p = pair[platform];
    if (!p.found) throw Object.assign(new Error("project not found"), { status: 404 });
    return renderCard(p.name, projectCardData(pair), host, { animated, progressBar: false }); // project cards switch platforms without the bar
  });

// Image URLs for the page metadata. The v= part changes every cache window so Discord fetches fresh numbers.
const version = () => Math.floor(Date.now() / CACHE_MS);

export function creatorImageUrl(origin: string, name: string, cf: string, animated: boolean) {
  const q = new URLSearchParams();
  if (cf && cf !== name) q.set("cf", cf);
  q.set("v", String(version()));
  return `${origin}/og/${encodeURIComponent(name)}.${animated ? "webp" : "png"}?${q}`;
}

// The twin is pinned in the URL so the image shows exactly the pair the page shows.
export function projectImageUrl(origin: string, platform: Platform, pair: Pair, animated: boolean) {
  const p = pair[platform], other = OTHER[platform], o = pair[other];
  const q = new URLSearchParams({ [other]: o.found ? o.id : "none", v: String(version()) });
  return `${origin}/og/p/${platform}/${encodeURIComponent(p.found ? p.id : "")}.${animated ? "webp" : "png"}?${q}`;
}
