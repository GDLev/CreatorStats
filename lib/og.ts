// Discord / OpenGraph cards: a creator's or a project's stats drawn as a 1200x630 PNG, or an animated WebP.
import { renderCard, renderCompareCard, renderHomeCard } from "./og-card.js";
import { EXAMPLE_USER } from "./example";
import { cached, CACHE_MS, displayName, stats, projectPair, OTHER, type Pair, type Platform } from "./platforms";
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
  renderOnce(`og:${animated ? "webp" : "png"}:${name.toLowerCase()}:${cf.toLowerCase()}:${host.toLowerCase()}`,
    async () => { const s = await stats(name, cf); return renderCard(displayName(s, name), s, host, { animated }); });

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
  renderOnce(`ogp:${animated ? "webp" : "png"}:${platform}:${ref.toLowerCase()}:${String(otherRef).toLowerCase()}:${host.toLowerCase()}`, async () => {
    const pair = await projectPair(platform, ref, otherRef);
    const p = pair[platform];
    if (!p.found) throw Object.assign(new Error("project not found"), { status: 404 });
    return renderCard(p.name, projectCardData(pair), host, { animated, progressBar: false }); // project cards switch platforms without the bar
  });

// Image URLs for the page metadata. The v= part changes every cache window so Discord fetches fresh numbers;
// CARD_REV is bumped when the card's drawing changes, so Discord drops images it saved from older code.
// (Each card is cached per host too: the host is printed on it.)
const CARD_REV = 3;
const version = () => `${Math.floor(Date.now() / CACHE_MS)}.${CARD_REV}`;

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

// Compare card for /compare/A/B. A side nobody has on either platform shows "Not found".
export const ogCompareImage = (a: string, cfa: string, b: string, cfb: string, host: string) =>
  renderOnce(`ogc:${a.toLowerCase()}:${cfa.toLowerCase()}:${b.toLowerCase()}:${cfb.toLowerCase()}:${host.toLowerCase()}`, async () => {
    const [sa, sb] = await Promise.all([stats(a, cfa), stats(b, cfb)]);
    const found = (s: Awaited<ReturnType<typeof stats>>) => (s.mr.found || s.cf.found ? s : null);
    return renderCompareCard({ name: displayName(sa, a), s: found(sa) }, { name: displayName(sb, b), s: found(sb) }, host);
  });

export function compareImageUrl(origin: string, a: string, cfa: string, b: string, cfb: string) {
  const q = new URLSearchParams();
  if (cfa && cfa !== a) q.set("cfa", cfa);
  if (cfb && cfb !== b) q.set("cfb", cfb);
  q.set("v", String(version()));
  return `${origin}/og/compare/${encodeURIComponent(a)}/${encodeURIComponent(b)}.png?${q}`;
}

// The home page's card, with the example creator's live numbers.
export const ogHomeImage = (host: string) =>
  renderOnce(`ogh:${host.toLowerCase()}`, async () => {
    const s = await stats(EXAMPLE_USER, EXAMPLE_USER);
    return renderHomeCard(displayName(s, EXAMPLE_USER), s, host);
  });

export const homeImageUrl = (origin: string) => `${origin}/banner.png?v=${version()}`;
