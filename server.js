// CreatorStats — Modrinth + CurseForge stats for a creator, with Discord/OpenGraph embeds.
// Run: node server.js   (optional env: PORT, CF_API_KEY). Public JSON API at /api/v1 and MCP server at /mcp (api.js).
import http from "node:http";
import fs, { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderCard } from "./og.js";
import { createApi, rateLimit, rateHeaders, secs } from "./api.js";
import { DOCS_CSS, devPanel, apiDocs, mcpDocs, EXAMPLE_USER } from "./docs.js";

const PORT = process.env.PORT || 3000;
const CF_API_KEY = process.env.CF_API_KEY || ""; // from console.curseforge.com (put in .env) — enables CurseForge star counts
const UA = "creatorstats/1.0 (open-source stats page)";
const CACHE_MS = 10 * 60 * 1000;
const TOP_N = 5; // projects listed per platform on the page (the Discord embed shows the top 3)

const cache = new Map();
async function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.v;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  return v;
}

async function getJSON(url, headers = {}, init = {}) {
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...headers } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${new URL(url).host} responded ${r.status}`);
  return r.json();
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n]); }
  }));
  return out;
}

// Sum of star counts across all projects; null when the platform gave us none (e.g. CurseForge without an API key).
const sumStars = list => list.some(p => p.stars != null) ? list.reduce((s, p) => s + (p.stars || 0), 0) : null;

// ---------- Modrinth ----------
async function modrinth(username) {
  const enc = encodeURIComponent(username);
  const user = await getJSON(`https://api.modrinth.com/v2/user/${enc}`);
  if (!user) return { found: false };
  const projects = (await getJSON(`https://api.modrinth.com/v2/user/${enc}/projects`)) || [];
  const list = projects.map(p => ({
    name: p.title,
    url: `https://modrinth.com/${p.project_type}/${p.slug}`,
    ref: p.slug, page: `/p/mr/${encodeURIComponent(p.slug)}`,
    icon: p.icon_url,
    downloads: p.downloads,
    stars: p.followers,
  }));
  return {
    found: true,
    username: user.username,
    avatar: user.avatar_url,
    profile: `https://modrinth.com/user/${user.username}`,
    total: list.reduce((s, p) => s + p.downloads, 0),
    stars: sumStars(list),
    count: list.length,
    all: list.map(p => ({ name: p.name, ref: p.ref })), // every project, for cross-platform matching
    top: list.sort((a, b) => b.downloads - a.downloads).slice(0, TOP_N),
    starLabel: "followers",
  };
}

// ---------- CurseForge ----------
// Username -> project IDs via CFWidget (CurseForge's official API has no username lookup).
// Stats via the official API when CF_API_KEY is set (one batch call, includes thumbs-up),
// otherwise per-project via CFWidget (downloads only).
async function curseforge(username) {
  const author = await getJSON(`https://api.cfwidget.com/author/search/${encodeURIComponent(username)}`).catch(() => null);
  if (!author || author.error || !author.id) return { found: false };
  const ids = (author.projects || []).map(p => p.id);

  let list = [];
  if (CF_API_KEY && ids.length) {
    const res = await getJSON("https://api.curseforge.com/v1/mods", { "x-api-key": CF_API_KEY, "Content-Type": "application/json" },
      { method: "POST", body: JSON.stringify({ modIds: ids }) });
    list = (res?.data || []).map(m => ({
      name: m.name, url: m.links?.websiteUrl, icon: m.logo?.thumbnailUrl, ref: String(m.id), page: `/p/cf/${m.id}`,
      downloads: m.downloadCount, stars: m.favoriteCount ?? null, // thumbsUpCount is always 0; favoriteCount is the star shown on the site
    }));
  } else {
    const rows = await mapLimit(ids, 8, id => getJSON(`https://api.cfwidget.com/${id}`).catch(() => null));
    list = rows.filter(r => r && !r.error && r.downloads).map(r => ({
      name: r.title, url: r.urls?.curseforge, icon: r.thumbnail, ref: String(r.id), page: `/p/cf/${r.id}`,
      downloads: r.downloads.total, stars: null,
    }));
  }
  const top = list.sort((a, b) => b.downloads - a.downloads).slice(0, TOP_N);
  return {
    found: true,
    username: author.username,
    avatar: null,
    profile: `https://www.curseforge.com/members/${encodeURIComponent(author.username.toLowerCase())}/projects`,
    total: list.reduce((s, p) => s + (p.downloads || 0), 0),
    stars: sumStars(list),
    count: list.length,
    all: list.map(p => ({ name: p.name, ref: p.ref })), // every project, for cross-platform matching
    top,
    starLabel: "stars",
    partial: list.length < ids.length,
  };
}

// ---------- single project: totals + the last 5 versions/files ----------
const VERSIONS_N = 5;
const NOT_LOADER = /^(server|client|java\b)/i;
const span = list => list.length ? (list.length > 1 ? `${list[0]} – ${list[list.length - 1]}` : list[0]) : "";

async function mrProject(ref) {
  const enc = encodeURIComponent(ref);
  const p = await getJSON(`https://api.modrinth.com/v2/project/${enc}`);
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

const cfSplit = vs => ({
  mc: span(vs.filter(v => /^\d/.test(v))),
  loaders: vs.filter(v => !/^\d/.test(v) && !NOT_LOADER.test(v)),
});
const CF_TYPES = ["", "release", "beta", "alpha"];

// The official CurseForge API (and CFWidget) report per-file downloads far below what curseforge.com shows,
// so the version list comes from the endpoint the website's own Files tab uses. It is undocumented, so any
// failure (or an unexpected shape) falls back to the official numbers.
async function cfSiteFiles(id) {
  try {
    const j = await getJSON(`https://www.curseforge.com/api/v1/mods/${id}/files?pageIndex=0&pageSize=${VERSIONS_N}&sort=dateCreated&sortDescending=true&removeAlphas=false`,
      {}, { signal: AbortSignal.timeout(6000) });
    if (!Array.isArray(j?.data) || !j.data.length || typeof j.data[0].totalDownloads !== "number") return null;
    return { count: j.pagination?.totalCount ?? j.data.length, files: j.data };
  } catch { return null; }
}

async function cfProject(id) {
  if (!/^\d+$/.test(id)) return { found: false };
  const [p, site] = await Promise.all([cfProjectBase(id), cfSiteFiles(id)]);
  if (p.found && site) {
    p.versionCount = site.count;
    p.versions = site.files.map(x => ({
      name: x.displayName || x.fileName, downloads: x.totalDownloads, date: x.dateCreated,
      ...cfSplit(x.gameVersions || []), type: CF_TYPES[x.releaseType] || "release",
      url: p.url ? `${p.url}/files/${x.id}` : null,
    }));
  }
  return p;
}

async function cfProjectBase(id) {
  const split = cfSplit;
  if (CF_API_KEY) {
    const h = { "x-api-key": CF_API_KEY };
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
        ...split(x.gameVersions || []), type: ["", "release", "beta", "alpha"][x.releaseType] || "release",
        url: web ? `${web}/files/${x.id}` : null,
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
      name: x.display || x.name, downloads: x.downloads, date: x.uploaded_at, ...split(x.versions || []), type: x.type, url: x.url,
    })),
  };
}

const project = (platform, ref) => cached(`p:${platform}:${ref.toLowerCase()}`, () => platform === "mr" ? mrProject(ref) : cfProject(ref));
const mrUser = name => cached("mr:" + name.toLowerCase(), () => modrinth(name)).catch(e => ({ found: false, error: e.message }));
const cfUser = name => cached("cf:" + name.toLowerCase(), () => curseforge(name)).catch(e => ({ found: false, error: e.message }));

// The same project on both platforms is matched by name, ignoring case, spaces and punctuation.
const normName = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const findSame = (list, name) => (list || []).find(p => normName(p.name) === normName(name))?.ref || null;
const OTHER = { mr: "cf", cf: "mr" };

// Loads a project plus its twin on the other platform. otherRef: a known ref, "none" to skip,
// or undefined to look it up among the author's projects there (same username).
async function projectPair(platform, ref, otherRef) {
  const p = await project(platform, ref);
  const out = { [platform]: p, [OTHER[platform]]: { found: false } };
  if (!p.found) return out;
  const other = OTHER[platform];
  if (otherRef === undefined && p.author) {
    const u = await (other === "mr" ? mrUser(p.author) : cfUser(p.author));
    otherRef = u.found ? findSame(u.all, p.name) : null;
  }
  if (otherRef && otherRef !== "none")
    out[other] = await project(other, otherRef).catch(e => ({ found: false, error: e.message }));
  return out;
}

async function stats(mrName, cfName) {
  const [mr, cf] = await Promise.all([mrUser(mrName), cfUser(cfName)]);
  // Project links on the author page carry the twin's ref so the project page shows both columns.
  // ...and the profile they were opened from, so the project page links back to that same profile.
  const from = `&from=${encodeURIComponent(mrName)}${cfName && cfName !== mrName ? `&fcf=${encodeURIComponent(cfName)}` : ""}`;
  for (const [d, o, k] of [[mr, cf, "cf"], [cf, mr, "mr"]])
    for (const p of d.top || []) p.pageQ = `${p.page}?${k}=${encodeURIComponent((o.found && findSame(o.all, p.name)) || "none")}${from}`;
  const stars = mr.stars == null && cf.stars == null ? null : (mr.stars || 0) + (cf.stars || 0);
  return { mr, cf, total: (mr.total || 0) + (cf.total || 0), stars };
}

// ---------- rendering ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => n == null ? "—" : Number(n).toLocaleString("en-US");
const short = n => n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n);

const CSS = `
:root{--bg:#f6f5f2;--card:#fff;--ink:#17161a;--mute:#6b6873;--line:#e4e1da;--mr:#1bd96a;--mr-ink:#0a7a3a;--cf:#f16436;--cf-ink:#b5401a;--focus:#3b5bdb}
@media (prefers-color-scheme:dark){:root{--bg:#121115;--card:#1b1a1f;--ink:#efedf2;--mute:#9a96a3;--line:#2c2a32;--mr-ink:#4be38c;--cf-ink:#ff8a62}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 "Inter",system-ui,sans-serif}
.wrap{position:relative;z-index:1;max-width:860px;margin:0 auto;padding:40px 16px 20px;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
footer{margin-top:auto;padding-top:48px;text-align:center;font-size:12px;color:var(--mute);opacity:.7}
.heart{display:inline-block;margin:0 1px}
footer a{color:var(--ink);text-decoration:none;font-weight:600}footer a:hover{text-decoration:underline}
#bg{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
body{background-image:radial-gradient(1200px 600px at 10% -10%,color-mix(in srgb,var(--mr) 10%,transparent),transparent 60%),radial-gradient(1000px 600px at 110% 110%,color-mix(in srgb,var(--cf) 10%,transparent),transparent 60%);background-attachment:fixed;min-height:100vh}
a{color:inherit}h1{font-size:28px;letter-spacing:-.02em;margin:0 0 4px}.sub{color:var(--mute);margin:0 0 24px}
form{display:flex;gap:8px;flex-wrap:wrap}input{flex:1 1 220px;min-width:0;font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}
button:focus{outline:2px solid var(--focus);outline-offset:1px}
input:focus{outline:none;border-color:color-mix(in srgb,var(--ink) 35%,var(--line))}
button{font:inherit;font-weight:600;padding:10px 18px;border:0;border-radius:8px;background:var(--ink);color:var(--bg);cursor:pointer}
details{flex-basis:100%;color:var(--mute);font-size:12px;opacity:.55;transition:opacity .15s}
details:hover,details[open],details:focus-within{opacity:1}
summary{cursor:pointer;list-style:none;width:max-content}summary::-webkit-details-marker{display:none}
summary:hover{text-decoration:underline}
/* Controls are not text: clicking them should not start a selection. Body text stays selectable. */
button,summary,.dtabs a,.prov-list,.prov-btn,.devnote a,.doclink{-webkit-user-select:none;user-select:none}details input{margin-top:8px;width:100%;font-size:15px;line-height:1.5} /* same as the main name field; only the size of the summary text around it is smaller */
.head{display:flex;align-items:stretch;gap:18px;margin:36px 0 22px}.head img{width:92px;height:92px;flex:none;border-radius:18px;background:var(--line);object-fit:cover}
.head>div{display:flex;flex-direction:column;justify-content:space-between;min-width:0}
.uname{font-size:38px;font-weight:800;line-height:1.05;color:var(--ink);letter-spacing:-.03em;overflow-wrap:anywhere}
.grand{font-size:13px;color:var(--mute)}.totals{display:flex;gap:28px;flex-wrap:wrap;column-gap:28px;row-gap:4px}.grand b{display:block;font-size:22px;line-height:1.2;color:var(--ink);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;border-top:4px solid var(--c)}
.card.mr{--c:var(--mr);--k:var(--mr-ink)}.card.cf{--c:var(--cf);--k:var(--cf-ink)}
.card h2{margin:0;font-size:14px;color:var(--k);text-transform:uppercase;letter-spacing:.06em}
.card h2,.card h2 a{display:flex;align-items:center;gap:8px}.card h2 svg{width:18px;height:18px;flex:none;fill:currentColor}
.big{font-size:32px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin:6px 0 0}
.meta{color:var(--mute);font-size:13px;margin-bottom:14px}
ol{list-style:none;margin:0;padding:0}
/* Scroll list. The native scrollbar is hidden in every browser (Firefox on Windows can't be restyled)
   and replaced by a custom pill (.sb) drawn by LIST_JS; soft fades mark edges that still have content. */
.lw{position:relative}
.list{--ft:0px;--fb:0px;border-top:1px solid var(--line);max-height:200px;overflow-y:auto;overscroll-behavior:contain;
  scrollbar-width:none;
  -webkit-mask-image:linear-gradient(to bottom,transparent,#000 var(--ft),#000 calc(100% - var(--fb)),transparent);
  mask-image:linear-gradient(to bottom,transparent,#000 var(--ft),#000 calc(100% - var(--fb)),transparent)}
.list::-webkit-scrollbar{display:none}
.list.fade-top{--ft:28px}.list.fade-bottom{--fb:36px}
.list:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.sb{position:absolute;top:6px;bottom:6px;right:-12px;width:8px;opacity:0;transition:opacity .25s;touch-action:none}
.sb[hidden]{display:none}
.sb i{position:absolute;left:1px;right:1px;top:0;border-radius:99px;background:color-mix(in srgb,var(--c) 70%,transparent);
  transition:left .15s,right .15s,background-color .15s;cursor:grab}
.lw:hover .sb,.lw:focus-within .sb,.lw.scrolling .sb,.sb.drag{opacity:1}
.sb:hover i,.sb.drag i{left:0;right:0;background:var(--c)}.sb.drag i{cursor:grabbing}
.more{margin:0;padding:10px 0 2px;text-align:center;font-size:12px;color:var(--mute)}
.copy{margin:20px 0 0;text-align:center}
.copy button{all:unset;cursor:pointer;font-size:12px;color:var(--mute);opacity:.7;transition:opacity .15s}
.copy button:hover,.copy button:focus-visible{opacity:1;text-decoration:underline}
li{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
li img{width:36px;height:36px;border-radius:8px;flex:none;background:var(--line)}li .n{flex:1;min-width:0}
li .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;text-decoration:none}li .t:hover{text-decoration:underline}
li .s{font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
.empty{color:var(--mute);font-size:14px;padding:12px 0}
.pl{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;color:var(--mute);opacity:.6;transition:opacity .15s,background-color .15s,color .15s}
.pl svg{width:16px;height:16px;fill:currentColor}
.pl:hover,.pl:focus-visible{opacity:1;color:var(--k);background:color-mix(in srgb,var(--c) 14%,transparent)}
.crumb{margin:28px 0 0;font-size:13px}.crumb a{color:var(--mute);text-decoration:none}.crumb a:hover{color:var(--ink);text-decoration:underline}
.crumb+.head{margin-top:14px}.psum{margin:-6px 0 20px;font-size:14px}
.vers{border-top:1px solid var(--line);margin-top:14px}
.ver{gap:16px}.ver .s{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vbar{display:block;height:4px;margin-top:8px;border-radius:99px;background:var(--line);overflow:hidden}
.vbar i{display:block;height:100%;border-radius:inherit;background:var(--c)}
.vd{min-width:72px;text-align:right;font-size:18px;font-variant-numeric:tabular-nums;letter-spacing:-.01em;flex:none}
.tag{text-transform:uppercase;font-size:10px;letter-spacing:.06em;font-weight:700;color:var(--k)}
.nf{margin-top:36px;padding:28px;border:1px solid var(--line);border-radius:14px;background:color-mix(in srgb,var(--card) 88%,transparent)}
.nf-ico{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:color-mix(in srgb,var(--ink) 6%,var(--card));color:var(--mute)}
.nf-ico svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round}
.nf h2{margin:16px 0 6px;font-size:22px;letter-spacing:-.02em;overflow-wrap:anywhere}
.nf p{margin:0;color:var(--mute);max-width:60ch}
.nf-cf{margin-top:18px;padding:9px 16px;font-size:14px;background:transparent;color:var(--ink);border:1px solid var(--line)}
.nf-cf:hover{border-color:color-mix(in srgb,var(--ink) 35%,var(--line))}
`;

// Interactive background: drifting stars, hearts, sparkles, download arrows, gems and pluses in the two platform colours.
// Shapes near the cursor get pushed away, tilt and light up; a click sends out a ripple.
// Static (single frame) for prefers-reduced-motion; pauses while the tab is hidden.
const BG_JS = `(() => {
  const c = document.getElementById("bg"), x = c.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let W, H, dpr, blocks = [], mouse = { x: -1e4, y: -1e4 }, ripples = [], cols;
  // 24x24 icon paths, centred on 0,0. Weights make stars and hearts the most common.
  const SHAPES = [
    "M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.5l7.1-.6z",                       // star
    "M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.6 1.1 5.4 3 1.8-1.9 3.4-3 5.4-3 3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z", // heart
    "M12 2c.6 5 2.9 8.4 10 10-7.1 1.6-9.4 5-10 10-.6-5-2.9-8.4-10-10 7.1-1.6 9.4-5 10-10z",           // sparkle
    "M10 3h4v8h4l-6 7-6-7h4zM5 19h14v2H5z",                                                          // download arrow
    "M6 3h12l4 6-10 12L2 9z",                                                                        // gem
    "M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z",                                                              // plus
  ].map(d => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix().translate(-12, -12)); return p; });
  const pickShape = () => { const r = Math.random(); return r < .3 ? 0 : r < .55 ? 1 : r < .72 ? 2 : r < .84 ? 3 : r < .94 ? 4 : 5; };
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = [css("--mr"), css("--cf"), css("--mute")];
    const n = Math.round(Math.min(90, W * H / 16000));
    blocks = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, s: 10 + Math.random() * 14, k: pickShape(),
      vx: (Math.random() - .5) * .15, vy: -.1 - Math.random() * .25,
      r: (Math.random() - .5) * .8, vr: (Math.random() - .5) * .003,
      c: Math.random() < .42 ? 0 : Math.random() < .72 ? 1 : 2, glow: 0, ox: 0, oy: 0,
    }));
  }
  function frame() {
    x.clearRect(0, 0, W, H);
    for (const r of ripples) r.t += 1;
    ripples = ripples.filter(r => r.t < 70);
    for (const b of blocks) {
      b.x += b.vx; b.y += b.vy; b.r += b.vr;
      if (b.y < -30) { b.y = H + 30; b.x = Math.random() * W; }
      if (b.x < -30) b.x = W + 30; else if (b.x > W + 30) b.x = -30;
      let dx = b.x + b.ox - mouse.x, dy = b.y + b.oy - mouse.y, d = Math.hypot(dx, dy), near = Math.max(0, 1 - d / 160);
      for (const r of ripples) {
        const rx = b.x - r.x, ry = b.y - r.y, rd = Math.hypot(rx, ry), ring = r.t * 7;
        const hit = Math.max(0, 1 - Math.abs(rd - ring) / 40) * (1 - r.t / 70);
        if (hit) { b.ox += rx / (rd || 1) * hit * 3; b.oy += ry / (rd || 1) * hit * 3; b.glow = Math.max(b.glow, hit); }
      }
      b.ox += (dx / (d || 1)) * near * 2.2; b.oy += (dy / (d || 1)) * near * 2.2;
      b.ox *= .93; b.oy *= .93;
      b.glow = Math.max(near, b.glow * .95);
      x.save(); x.translate(b.x + b.ox, b.y + b.oy); x.rotate(b.r + b.glow * .6);
      x.scale(b.s / 24, b.s / 24);
      x.globalAlpha = .2 + b.glow * .6; x.fillStyle = cols[b.c];
      x.fill(SHAPES[b.k]);
      x.restore();
    }
    if (!still && !document.hidden) requestAnimationFrame(frame);
  }
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
  addEventListener("pointerdown", e => { if (!e.target.closest("a,button,input,summary")) ripples.push({ x: e.clientX, y: e.clientY, t: 0 }); });
  addEventListener("resize", () => { resize(); if (still) frame(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !still) requestAnimationFrame(frame); });
  resize(); frame();
})();`;

// Custom scrollbar for project lists (same look in every browser): sizes/positions the pill, supports
// dragging it and clicking the track, shows it briefly while scrolling, and toggles the edge fades.
const LIST_JS = `window.initLists = () => document.querySelectorAll(".lw").forEach(w => {
  const l = w.querySelector(".list"), sb = w.querySelector(".sb"), th = sb.querySelector("i");
  let hideT, drag = null;
  const max = () => l.scrollHeight - l.clientHeight;
  const u = () => {
    const m = max(); sb.hidden = m <= 1;
    l.classList.toggle("fade-top", l.scrollTop > 2); l.classList.toggle("fade-bottom", l.scrollTop < m - 2);
    if (m <= 1) return;
    const track = sb.clientHeight, h = Math.max(28, track * l.clientHeight / l.scrollHeight);
    th.style.height = h + "px"; th.style.transform = "translateY(" + (l.scrollTop / m) * (track - h) + "px)";
  };
  l.addEventListener("scroll", () => { u(); w.classList.add("scrolling"); clearTimeout(hideT); hideT = setTimeout(() => w.classList.remove("scrolling"), 700); }, { passive: true });
  sb.addEventListener("pointerdown", e => {
    e.preventDefault(); sb.setPointerCapture(e.pointerId); sb.classList.add("drag");
    const r = sb.getBoundingClientRect(), h = th.offsetHeight;
    if (e.target !== th) l.scrollTop = ((e.clientY - r.top - h / 2) / (r.height - h)) * max(); // click on track: jump there
    drag = { y: e.clientY, top: l.scrollTop, ratio: max() / (r.height - h) };
  });
  sb.addEventListener("pointermove", e => { if (drag) l.scrollTop = drag.top + (e.clientY - drag.y) * drag.ratio; });
  const end = () => { drag = null; sb.classList.remove("drag"); };
  sb.addEventListener("pointerup", end); sb.addEventListener("pointercancel", end);
  addEventListener("resize", u); u();
});
initLists();`;

// Page-to-page transitions. Internal links and the search form are fetched and swapped in place, so the
// animation runs in every browser (no reliance on cross-document View Transitions). With the View
// Transitions API, the title and search bar stay put, the content slides/fades, the avatar morphs, and a
// project's icon and name fly from its row into the project header (and back). Without it, the new
// content slides in with a plain CSS animation.
const NAV_CSS = `
h1{view-transition-name:brand}form{view-transition-name:search}.dtabs{view-transition-name:doctabs}
:root{view-transition-name:none}.wrap{view-transition-name:content}
.uhead img{view-transition-name:avatar}.uhead .uname{view-transition-name:uname}
.phead img,.dhead .ico{view-transition-name:hero}.phead .uname,.dhead .uname{view-transition-name:hero-title}
::view-transition-group(content){animation:none}
/* Snapshots keep their real size, centred like the page column, so a narrower or wider page is never stretched. */
::view-transition-old(content),::view-transition-new(content){width:auto;height:auto;left:50%;translate:-50% 0}
::view-transition-old(content){animation:vt-out .22s ease-in both}
::view-transition-new(content){animation:vt-in .48s cubic-bezier(.2,.8,.2,1) .08s both}
@keyframes vt-out{to{opacity:0;transform:translateY(-10px)}}
@keyframes vt-in{from{opacity:0;transform:translateY(22px)}}
::view-transition-group(*){animation-duration:.5s;animation-timing-function:cubic-bezier(.2,.8,.2,1)}
::view-transition-old(hero-title),::view-transition-new(hero-title),::view-transition-old(uname),::view-transition-new(uname){height:100%;width:auto;object-fit:none;object-position:left center}
.wrap>:not(h1,form,footer,.dtabs){transition:opacity .25s}
html.nav-pending .wrap>:not(h1,form,footer,.dtabs){opacity:.45}
.wrap.enter>:not(h1,form,footer,.dtabs){animation:vt-in .48s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*),.wrap.enter>*{animation:none!important}}`;

const NAV_JS = `(() => {
  const H = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)");
  const setName = (el, n) => el && (el.style.viewTransitionName = n);
  const clear = () => document.querySelectorAll("li img,li .t,[data-hero-img],[data-hero-title]").forEach(el => el.style.viewTransitionName = "");
  // Something on the page that stands for another page's header: a project row (its chart link points there)
  // or a block marked data-hero="<path>" (the MCP block on the home page, for the MCP docs).
  const tag = el => { if (el) { setName(el.querySelector("[data-hero-img],img"), "hero"); setName(el.querySelector("[data-hero-title],.t"), "hero-title"); } };
  const rowFor = path => document.querySelector(\`[data-hero="\${CSS.escape(path)}"]\`) || [...document.querySelectorAll("a.pl")].find(a => a.pathname === path)?.closest("li");
  const heroPage = p => p.startsWith("/p/") || p.startsWith("/docs/");
  const ours = u => u.origin === location.origin && /^\\/(u|p\\/|docs\\/|$)/.test(u.pathname) && !/\\.(png|webp|gif)$/.test(u.pathname);
  let cur = location.pathname, seq = 0, vt = null;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  history.replaceState({ scroll: scrollY }, "");

  async function go(url, push) {
    const id = ++seq, from = cur;
    H.classList.add("nav-pending");
    let html, final;
    try {
      const r = await fetch(url, { headers: { Accept: "text/html" } });
      if (!(r.headers.get("content-type") || "").includes("text/html")) throw 0;
      html = await r.text(); final = r.url;
    } catch { location.href = url; return; }
    if (id !== seq) return; // a newer navigation started meanwhile
    const doc = new DOMParser().parseFromString(html, "text/html"), next = doc.querySelector(".wrap");
    if (!next) { location.href = url; return; }
    const to = new URL(final).pathname;
    if (push) history.replaceState({ scroll: scrollY }, "");
    const swap = () => {
      H.classList.remove("nav-pending"); clear();
      document.title = doc.title;
      document.querySelector(".wrap").replaceWith(document.adoptNode(next));
      next.querySelectorAll("script").forEach(s => { const n = document.createElement("script"); n.textContent = s.textContent; s.replaceWith(n); });
      if (push) history.pushState({ scroll: 0 }, "", final);
      scrollTo(0, push ? 0 : history.state?.scroll || 0);
      cur = to; window.initLists?.();
      if (heroPage(from) && !heroPage(to)) tag(rowFor(from)); // project/docs -> back: the header lands back in its row or block
    };
    if (!heroPage(from) && heroPage(to)) tag(rowFor(to)); // -> project/docs: this row or block flies into the header
    if (still.matches || document.hidden) return swap(); // hidden tabs never paint, so a transition would stall
    if (document.startViewTransition) {
      try {
        vt?.skipTransition();
        const t = vt = document.startViewTransition(swap);
        t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
        t.finished.catch(() => {}).finally(() => { clear(); if (vt === t) vt = null; });
        return;
      } catch {}
    }
    swap();
    next.classList.add("enter"); setTimeout(() => next.classList.remove("enter"), 600);
  }

  addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download") || !ours(a)) return;
    if (a.pathname === location.pathname && a.search === location.search && a.hash) return;
    e.preventDefault(); go(a.href, true);
  });
  addEventListener("submit", e => {
    const f = e.target, n = f.elements.name?.value.trim(), cf = f.elements.cf?.value.trim();
    if (!n || f.getAttribute("action") !== "/u") return;
    e.preventDefault();
    go("/u/" + encodeURIComponent(n) + (cf && cf !== n ? "?cf=" + encodeURIComponent(cf) : ""), true);
  });
  addEventListener("popstate", () => go(location.href, false));
})();`;

// Site icon: rising bars in Modrinth green / CurseForge orange. Served at /icon.svg.
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f1d26"/><stop offset="1" stop-color="#121115"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ee584"/><stop offset="1" stop-color="#1bb85c"/></linearGradient><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a4d"/><stop offset="1" stop-color="#e2502a"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#bg)"/><rect x="104" y="268" width="80" height="140" rx="22" fill="url(#g)" opacity="0.55"/><rect x="216" y="188" width="80" height="220" rx="22" fill="url(#o)"/><rect x="328" y="104" width="80" height="304" rx="22" fill="url(#g)"/></svg>`;

function page({ title, og, body, cls = "" }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><meta name="theme-color" content="#121115">
<title>${esc(title)}</title>${og || ""}<style>${CSS}${NAV_CSS}${DOCS_CSS}</style></head><body><canvas id="bg" aria-hidden="true"></canvas><div class="wrap${cls ? " " + cls : ""}">${body}<footer>made with <span class="heart" aria-label="love">❤️</span> by <a href="https://gdlev.dev" target="_blank" rel="noopener">GDLev</a></footer></div><script>${NAV_JS}${BG_JS}${LIST_JS}</script></body></html>`;
}

function form(mr = "", cf = "") {
  return `<form action="/u" method="get">
<input name="name" value="${esc(mr)}" placeholder="Username (Modrinth / CurseForge)" required autocomplete="off" aria-label="Username">
<button>Show stats</button>
<details${cf && cf !== mr ? " open" : ""}><summary>Different name on CurseForge?</summary>
<input name="cf" value="${esc(cf && cf !== mr ? cf : "")}" placeholder="CurseForge username (optional)" aria-label="CurseForge username"></details>
</form>`;
}

// Platform logos (Simple Icons, CC0). Filled with currentColor so they follow the card's accent.
const ICONS = {
  mr: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.252.004a11.78 11.768 0 0 0-8.92 3.73 11 10.999 0 0 0-2.17 3.11 11.37 11.359 0 0 0-1.16 5.169c0 1.42.17 2.5.6 3.77.24.759.77 1.899 1.17 2.529a12.3 12.298 0 0 0 8.85 5.639c.44.05 2.54.07 2.76.02.2-.04.22.1-.26-1.7l-.36-1.37-1.01-.06a8.5 8.489 0 0 1-5.18-1.8 5.34 5.34 0 0 1-1.3-1.26c0-.05.34-.28.74-.5a37.572 37.545 0 0 1 2.88-1.629c.03 0 .5.45 1.06.98l1 .97 2.07-.43 2.06-.43 1.47-1.47c.8-.8 1.48-1.5 1.48-1.52 0-.09-.42-1.63-.46-1.7-.04-.06-.2-.03-1.02.18-.53.13-1.2.3-1.45.4l-.48.15-.53.53-.53.53-.93.1-.93.07-.52-.5a2.7 2.7 0 0 1-.96-1.7l-.13-.6.43-.57c.68-.9.68-.9 1.46-1.1.4-.1.65-.2.83-.33.13-.099.65-.579 1.14-1.069l.9-.9-.7-.7-.7-.7-1.95.54c-1.07.3-1.96.53-1.97.53-.03 0-2.23 2.48-2.63 2.97l-.29.35.28 1.03c.16.56.3 1.16.31 1.34l.03.3-.34.23c-.37.23-2.22 1.3-2.84 1.63-.36.2-.37.2-.44.1-.08-.1-.23-.6-.32-1.03-.18-.86-.17-2.75.02-3.73a8.84 8.839 0 0 1 7.9-6.93c.43-.03.77-.08.78-.1.06-.17.5-2.999.47-3.039-.01-.02-.1-.02-.2-.03Zm3.68.67c-.2 0-.3.1-.37.38-.06.23-.46 2.42-.46 2.52 0 .04.1.11.22.16a8.51 8.499 0 0 1 2.99 2 8.38 8.379 0 0 1 2.16 3.449 6.9 6.9 0 0 1 .4 2.8c0 1.07 0 1.27-.1 1.73a9.37 9.369 0 0 1-1.76 3.769c-.32.4-.98 1.06-1.37 1.38-.38.32-1.54 1.1-1.7 1.14-.1.03-.1.06-.07.26.03.18.64 2.56.7 2.78l.06.06a12.07 12.058 0 0 0 7.27-9.4c.13-.77.13-2.58 0-3.4a11.96 11.948 0 0 0-5.73-8.578c-.7-.42-2.05-1.06-2.25-1.06Z"/></svg>`,
  cf: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.326 9.2145S23.2261 8.4418 24 6.1882h-7.5066V4.4H0l2.0318 2.3576V9.173s5.1267-.2665 7.1098 1.2372c2.7146 2.516-3.053 5.917-3.053 5.917L5.0995 19.6c1.5465-1.4726 4.494-3.3775 9.8983-3.2857-2.0565.65-4.1245 1.6651-5.7344 3.2857h10.9248l-1.0288-3.2726s-7.918-4.6688-.8336-7.1127z"/></svg>`,
};

const CHART_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18v2H3zM5 11h3v7H5zm5.5-6h3v13h-3zM16 14h3v4h-3z"/></svg>`;
const fmtDate = s => s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

// One platform column of the project page: totals, then the last VERSIONS_N versions/files with downloads.
function versionCard(cls, p) {
  const label = cls === "mr" ? "Modrinth" : "CurseForge", what = cls === "mr" ? "versions" : "files";
  if (!p.found) return `<section class="card ${cls}"><h2>${ICONS[cls]}${label}</h2><p class="empty">${p.error ? `Couldn't reach ${label} right now.` : `Not on ${label}.`}</p></section>`;
  const max = Math.max(1, ...p.versions.map(v => v.downloads || 0));
  const rows = p.versions.map(v => `<li class="ver"><div class="n">
<a class="t" href="${esc(v.url || p.url)}" target="_blank" rel="noopener">${esc(v.name)}</a>
<span class="s">${esc(fmtDate(v.date))}${v.mc ? ` · ${esc(v.mc)}` : ""}${v.loaders.length ? ` · ${esc(v.loaders.join(", "))}` : ""}${v.type && v.type !== "release" ? ` · <span class="tag">${esc(v.type)}</span>` : ""}</span>
<span class="vbar"><i style="width:${((v.downloads || 0) / max * 100).toFixed(1)}%"></i></span></div>
<b class="vd">${fmt(v.downloads)}</b></li>`).join("");
  return `<section class="card ${cls}"><h2><a href="${esc(p.url)}" target="_blank" rel="noopener" style="text-decoration:none">${ICONS[cls]}${label}</a></h2>
<p class="big">${fmt(p.downloads)}</p><div class="meta">downloads across ${fmt(p.versionCount)} ${what}${p.stars != null ? ` · ★ ${fmt(p.stars)} ${p.starLabel}` : ""}</div>
${rows ? `<ol class="vers">${rows}</ol>${p.versionCount > p.versions.length ? `<p class="more">latest ${p.versions.length} of ${fmt(p.versionCount)} ${what}</p>` : ""}` : `<p class="empty">No ${what} published yet.</p>`}
</section>`;
}

// Project page: combined header (both platforms), then a Modrinth and a CurseForge column side by side.
function projectBody(pair, back) {
  const { mr, cf } = pair, main = mr.found ? mr : cf;
  const total = (mr.found ? mr.downloads || 0 : 0) + (cf.found ? cf.downloads || 0 : 0);
  const starsList = [mr, cf].filter(p => p.found && p.stars != null);
  const author = main.author || (mr.found ? cf.author : mr.author);
  // Back to the profile this page was opened from; otherwise to the project author.
  const backHref = back ? `/u/${encodeURIComponent(back.name)}${back.cf && back.cf !== back.name ? `?cf=${encodeURIComponent(back.cf)}` : ""}` : author && `/u/${encodeURIComponent(author)}`;
  return `<p class="crumb">${backHref ? `<a href="${esc(backHref)}">← ${esc(back ? back.name : author)}</a>` : `<a href="/">← CreatorStats</a>`}</p>
<div class="head phead">${main.icon ? `<img src="${esc(main.icon)}" alt="">` : `<img alt="">`}<div><div class="uname">${esc(main.name)}</div><div class="totals">
<div class="grand"><b>${fmt(total)}</b>total downloads</div>
${starsList.length ? `<div class="grand"><b>★ ${fmt(starsList.reduce((s, p) => s + p.stars, 0))}</b>total stars</div>` : ""}</div></div></div>
${main.summary ? `<p class="sub psum">${esc(main.summary)}</p>` : ""}
<div class="grid">${versionCard("mr", mr)}${versionCard("cf", cf)}</div>`;
}

// Image path for a project card: /og/p/<platform>/<ref>.<ext>?<other>=<twin ref or none>. The twin is pinned
// in the URL so the image shows exactly the pair the page shows.
function projectImgPath(platform, pair, animated) {
  const p = pair[platform], other = OTHER[platform], o = pair[other];
  const q = new URLSearchParams({ [other]: o.found ? o.id : "none" });
  return `/og/p/${platform}/${encodeURIComponent(p.id)}.${animated ? "webp" : "png"}?${q}`;
}

function projectTags(platform, pair, origin, pageUrl, animated = false) {
  const main = pair.mr.found ? pair.mr : pair.cf;
  const img = `${origin}${projectImgPath(platform, pair, animated)}&v=${Math.floor(Date.now() / CACHE_MS)}`;
  return `<meta property="og:site_name" content="CreatorStats">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(main.name)} · Modrinth &amp; CurseForge version stats">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:type" content="image/${animated ? "webp" : "png"}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(main.name)}: Modrinth and CurseForge downloads for the latest versions">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="#1bd96a">`;
}

// Project pair -> the data shape renderCard (og.js) draws: version rows instead of project rows.
function projectCardData(pair) {
  const side = p => p.found ? {
    found: true, total: p.downloads, stars: p.stars,
    top: p.versions.map(v => ({ name: v.name, downloads: v.downloads, stars: null, noIcon: true })),
  } : { found: false };
  const main = pair.mr.found ? pair.mr : pair.cf, both = [pair.mr, pair.cf].filter(p => p.found);
  const withStars = both.filter(p => p.stars != null);
  return {
    avatar: main.icon || null, mr: side(pair.mr), cf: side(pair.cf),
    total: both.reduce((s, p) => s + (p.downloads || 0), 0),
    stars: withStars.length ? withStars.reduce((s, p) => s + p.stars, 0) : null,
  };
}

function platformCard(cls, label, d) {
  if (!d.found) return `<section class="card ${cls}"><h2>${ICONS[cls]}${label}</h2><p class="empty">${d.error ? "Couldn't reach " + label + " right now." : "No user found."}</p></section>`;
  const items = d.top.map(p => `<li>${p.icon ? `<img src="${esc(p.icon)}" alt="" loading="lazy">` : `<img alt="">`}
<div class="n"><a class="t" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>
<span class="s">${fmt(p.downloads)} downloads · ★ ${p.starsText ? esc(p.starsText) : fmt(p.stars)} ${d.starLabel}</span></div>
${p.page ? `<a class="pl" href="${esc(p.pageQ || p.page)}" title="Version stats" aria-label="Version stats for ${esc(p.name)}">${CHART_ICON}</a>` : ""}</li>`).join("");
  return `<section class="card ${cls}"><h2><a href="${esc(d.profile)}" target="_blank" rel="noopener" style="text-decoration:none">${ICONS[cls]}${label}</a></h2>
<p class="big">${fmt(d.total)}</p><div class="meta">downloads across ${d.count} project${d.count === 1 ? "" : "s"}${d.partial ? " (some unavailable)" : ""} · ★ ${fmt(d.stars)} ${d.starLabel}</div>
${items ? `<div class="lw"><div class="list" tabindex="0" aria-label="Top ${label} projects"><ol>${items}</ol>${d.count > TOP_N ? `<p class="more">${d.top.length} of ${d.count} projects</p>` : ""}</div><div class="sb" aria-hidden="true"><i></i></div></div>` : `<p class="empty">No projects yet.</p>`}</section>`;
}

// Profile page when nobody has that name on Modrinth or CurseForge. The search above keeps the name, selected,
// so typing replaces it; the button opens the CurseForge field for creators who use another name there.
const SEARCH_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>`;
function notFound(name, cf) {
  const other = cf && cf.toLowerCase() !== name.toLowerCase();
  return `<section class="nf" aria-live="polite"><span class="nf-ico">${SEARCH_ICON}</span>
<h2>Can't find ${esc(name)}</h2>
<p>${other ? `Nobody is called ${esc(name)} on Modrinth or ${esc(cf)} on CurseForge.` : "Nobody has this name on Modrinth or CurseForge."} Check the spelling and try again.</p>
${other ? "" : `<button type="button" class="nf-cf">Use a different name on CurseForge</button>`}
</section>
<script>(()=>{const f=document.querySelector('form[action="/u"]');if(!f)return;const i=f.elements.name;
if(matchMedia("(hover:hover)").matches){i.focus();i.select()}
const b=document.querySelector(".nf-cf");b&&(b.onclick=()=>{const d=f.querySelector("details");d.open=true;f.elements.cf.focus()})})()</script>`;
}

// Discord/OpenGraph tags: just a title plus the rendered stats card (see og.js) as a large image.
// With `animated`, the image is a looping animated WebP (page URL ?animated) instead of a PNG.
// (WebP rather than GIF: Discord shows GIF og:images as a still frame but plays animated WebP.)
function embedTags(name, cf, origin, pageUrl, animated = false) {
  const q = new URLSearchParams();
  if (cf && cf !== name) q.set("cf", cf);
  q.set("v", Math.floor(Date.now() / CACHE_MS)); // changes every cache window so Discord re-fetches fresh numbers
  const img = `${origin}/og/${encodeURIComponent(name)}.${animated ? "webp" : "png"}?${q}`;
  return `<meta property="og:site_name" content="CreatorStats">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(name)} · Modrinth &amp; CurseForge stats">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:type" content="image/${animated ? "webp" : "png"}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(name)}'s Modrinth and CurseForge download and star stats">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="#1bd96a">`;
}

// Cached embed image (PNG, or animated WebP when animated). Concurrent requests share one in-flight render.
const inflight = new Map();
function renderOnce(key, fn) {
  if (inflight.has(key)) return inflight.get(key);
  const p = cached(key, fn).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
const ogImage = (name, cf, animated, host) =>
  renderOnce(`og:${animated ? "webp" : "png"}:${name.toLowerCase()}:${cf.toLowerCase()}`,
    async () => renderCard(name, await stats(name, cf), host, { animated }));
// Project card. Throws "not found" so the route can 404.
const ogProjectImage = (platform, ref, otherRef, animated, host) =>
  renderOnce(`ogp:${animated ? "webp" : "png"}:${platform}:${ref.toLowerCase()}:${String(otherRef).toLowerCase()}`, async () => {
    const pair = await projectPair(platform, ref, otherRef);
    if (!pair[platform].found) throw Object.assign(new Error("project not found"), { status: 404 });
    return renderCard(pair[platform].name, projectCardData(pair), host, { animated, progressBar: false }); // project cards switch platforms without the bar
  });

// ---------- checked-users log (analytics only) ----------
// data/users.json: a list of every creator name looked up, with counts and timestamps. Usernames only — no IPs
// or visitor data. Kept in memory, written atomically (tmp file + rename) at most every 2 s.
const USERS_FILE = process.env.USERS_FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "users.json");
const users = new Map(); // lowercased name -> entry
try { for (const u of JSON.parse(fs.readFileSync(USERS_FILE, "utf8"))) users.set(u.name.toLowerCase(), u); }
catch (e) { if (e.code !== "ENOENT") console.error("users.json unreadable, starting a new one:", e.message); }
let saveTimer = null;
function saveUsers() {
  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    const list = [...users.values()].sort((a, b) => b.checks - a.checks || b.last.localeCompare(a.last));
    try {
      await fs.promises.mkdir(path.dirname(USERS_FILE), { recursive: true });
      await fs.promises.writeFile(USERS_FILE + ".tmp", JSON.stringify(list, null, 2));
      await fs.promises.rename(USERS_FILE + ".tmp", USERS_FILE);
    } catch (e) { console.error("users.json write failed:", e.message); }
  }, 2000);
}
// kind: "page" (stats page / API lookup) or "embed" (embed image fetched, e.g. by Discord)
function recordUser(name, cf, s, kind) {
  const key = name.toLowerCase(), now = new Date().toISOString();
  const u = users.get(key) || { name, checks: 0, embeds: 0, first: now };
  if (kind === "embed") u.embeds++; else u.checks++;
  Object.assign(u, {
    name, last: now,
    cf: cf.toLowerCase() !== key ? cf : undefined,
    modrinth: !!s.mr?.found, curseforge: !!s.cf?.found,
    downloads: s.total, stars: s.stars,
  });
  users.set(key, u);
  saveUsers();
}

// ---------- JSON API (/api/v1) and MCP server (/mcp), one-hour in-memory cache: see api.js ----------
const { handleApi, handleMcp, peekCreator } = createApi({ stats, projectPair, recordUser });
peekCreator(EXAMPLE_USER); // warm the home-page example
const originOf = req => `${req.headers["x-forwarded-proto"] || "http"}://${req.headers.host}`;

// ----------- views ----------
const VIEWS_DATA = "./data/views.txt";
if (!existsSync(VIEWS_DATA)) fs.writeFileSync(VIEWS_DATA, "");
let views = fs.readFileSync(VIEWS_DATA);
let views_readable = 0;
try {
  views_readable = Number(views);
} catch {}
setInterval(() => fs.writeFileSync(VIEWS_DATA, views_readable.toString()), 5 * 1000 * 60);

// ---------- server ----------
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const send = (code, html, type = "text/html; charset=utf-8") => { res.writeHead(code, { "Content-Type": type }); res.end(html); };

  try {
    if (url.pathname === "/icon.svg") {
      res.writeHead(200, { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" });
      return res.end(FAVICON_SVG);
    }
    // Browsers and crawlers request /favicon.ico by default; point them at the SVG.
    if (url.pathname === "/favicon.ico") {
      res.writeHead(301, { Location: "/icon.svg" });
      return res.end();
    }

    // /u?name=X&cf=Y  ->  /u/X?cf=Y  (pretty, shareable URL)
    if (url.pathname === "/u") {
      views_readable++;
      const name = (url.searchParams.get("name") || "").trim();
      const cf = (url.searchParams.get("cf") || "").trim();
      if (!name) { res.writeHead(302, { Location: "/" }); return res.end(); }
      const q = new URLSearchParams();
      if (cf && cf !== name) q.set("cf", cf);
      if (url.searchParams.has("animated")) q.set("animated", "");
      const qs = q.toString().replace(/animated=(&|$)/, "animated$1");
      res.writeHead(302, { Location: `/u/${encodeURIComponent(name)}${qs ? "?" + qs : ""}` });

      return res.end();
    }

    if (url.pathname === "/views") {
      res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "public, max-age=600" });
      return res.end(views_readable.toString());
    }

    if (await handleApi(req, res, url) || await handleMcp(req, res, url)) return;
    if (url.pathname === "/docs" || url.pathname === "/docs/") { res.writeHead(302, { Location: "/docs/api" }); return res.end(); }
    if (url.pathname === "/docs/api" || url.pathname === "/docs/mcp") {
      const api = url.pathname === "/docs/api";
      return send(200, page({
        title: `${api ? "JSON API" : "MCP server"} · CreatorStats`, cls: "docs",
        og: `<meta property="og:site_name" content="CreatorStats"><meta property="og:title" content="CreatorStats ${api ? "JSON API" : "MCP server"}"><meta property="og:description" content="${api ? "Free JSON API for Modrinth + CurseForge creator stats." : "Ask Claude or any MCP client about Modrinth + CurseForge downloads."}"><meta name="theme-color" content="#1bd96a">`,
        body: (api ? apiDocs : mcpDocs)(originOf(req)),
      }));
    }

    // /og/<name>.png?cf=Y  ->  1200x630 stats card for Discord embeds
    // /og/<name>.webp?cf=Y ->  animated version (old .gif links get the same animated WebP)
    const og = url.pathname.match(/^\/og\/([^/]+)\.(png|webp|gif)$/); // single segment, so /og/p/... falls through
    if (og) {
      const name = decodeURIComponent(og[1]).slice(0, 64), animated = og[2] !== "png";
      const cf = (url.searchParams.get("cf") || name).slice(0, 64);
      const img = await ogImage(name, cf, animated, req.headers.host);
      stats(name, cf).then(s => recordUser(name, cf, s, "embed")).catch(() => {}); // cached, so free
      res.writeHead(200, { "Content-Type": animated ? "image/webp" : "image/png", "Content-Length": img.length, "Cache-Control": "public, max-age=600" });
      return res.end(img);
    }

    // /p/mr/<slug-or-id>, /p/cf/<numeric id>  ->  project page with the latest versions' downloads
    const pm = url.pathname.match(/^\/p\/(mr|cf)\/([^/]+)\/?$/);
    if (pm) {
      // ?cf=<id> / ?mr=<slug> names the twin on the other platform ("none" = skip); otherwise it's looked up.
      const ref = decodeURIComponent(pm[2]).slice(0, 80), other = OTHER[pm[1]];
      const otherRef = url.searchParams.has(other) ? url.searchParams.get(other).slice(0, 80) || "none" : undefined;
      const pair = await projectPair(pm[1], ref, otherRef).catch(e => ({ [pm[1]]: { found: false, error: e.message } }));
      const p = pair[pm[1]], label = pm[1] === "mr" ? "Modrinth" : "CurseForge";
      if (!p.found) return send(p.error ? 502 : 404, page({ title: "Project not found · CreatorStats",
        body: `<p class="crumb"><a href="/">← CreatorStats</a></p><p class="empty">${p.error ? `Couldn't reach ${label} right now.` : `No ${label} project “${esc(ref)}”.`}</p>` }));
      const proto = req.headers["x-forwarded-proto"] || "http";
      const origin = `${proto}://${req.headers.host}`;
      const animated = url.searchParams.has("animated");
      // Discord fetches the page first, then the image: start rendering the animation now so it's ready.
      if (animated) ogProjectImage(pm[1], p.id, pair[other].found ? pair[other].id : "none", true, req.headers.host).catch(() => {});
      return send(200, page({ title: `${p.name} · CreatorStats`,
        og: projectTags(pm[1], pair, origin, origin + url.pathname + url.search, animated), body: projectBody(pair, url.searchParams.get("from") ? { name: url.searchParams.get("from").slice(0, 64), cf: (url.searchParams.get("fcf") || "").slice(0, 64) } : null) }));
    }

    // /og/p/<mr|cf>/<ref>.png?cf=|mr=<twin|none>  ->  project card (.webp = animated)
    const opm = url.pathname.match(/^\/og\/p\/(mr|cf)\/([^/]+)\.(png|webp|gif)$/);
    if (opm) {
      const ref = decodeURIComponent(opm[2]).slice(0, 80), other = OTHER[opm[1]], animated = opm[3] !== "png";
      const otherRef = url.searchParams.has(other) ? url.searchParams.get(other).slice(0, 80) || "none" : undefined;
      let img;
      try { img = await ogProjectImage(opm[1], ref, otherRef, animated, req.headers.host); }
      catch (e) { if (e.status === 404) return send(404, "Not found", "text/plain"); throw e; }
      res.writeHead(200, { "Content-Type": animated ? "image/webp" : "image/png", "Content-Length": img.length, "Cache-Control": "public, max-age=600" });
      return res.end(img);
    }

    const m = url.pathname.match(/^\/u\/([^/]+)\/?$/);
    if (!m && url.pathname.startsWith("/api/")) { // old JSON endpoint: same limit as /api/v1
      const rl = rateLimit("api", req);
      if (!rl.ok) { res.writeHead(429, { "Content-Type": "application/json", "Cache-Control": "no-store", ...rateHeaders(rl) }); return res.end(JSON.stringify({ error: `Too many requests. Try again in ${secs(rl.retryAfter)}.`, retry_after: rl.retryAfter, limit_per_minute: rl.limit }, null, 2)); }
    }
    if (m || url.pathname.startsWith("/api/")) {
      const name = decodeURIComponent(m ? m[1] : url.pathname.slice(5)).slice(0, 64);
      const cf = (url.searchParams.get("cf") || name).slice(0, 64);
      const s = await stats(name, cf);
      recordUser(name, cf, s, "page");
      if (!m) return send(200, JSON.stringify(s, null, 2), "application/json");
      const proto = req.headers["x-forwarded-proto"] || "http";
      const origin = `${proto}://${req.headers.host}`;
      // Discord fetches the page first, then the image: start rendering the animation now so it's ready.
      if (url.searchParams.has("animated")) ogImage(name, cf, true, req.headers.host).catch(() => {});
      // Nobody by that name on either platform (and both answered): a short message instead of empty stats.
      if (!s.mr.found && !s.cf.found && !s.mr.error && !s.cf.error) return send(404, page({
        title: `${name} not found · CreatorStats`,
        og: `<meta property="og:site_name" content="CreatorStats"><meta property="og:title" content="${esc(name)} · CreatorStats"><meta name="robots" content="noindex">`,
        body: `<h1><a href="/" style="text-decoration:none">CreatorStats</a></h1><p class="sub">Modrinth + CurseForge downloads for a creator.</p>
${form(name, cf)}${notFound(name, cf)}`,
      }));
      const avatar = s.mr.avatar;
      return send(200, page({
        title: `${name} · CreatorStats`,
        og: embedTags(name, cf, origin, origin + url.pathname + url.search, url.searchParams.has("animated")),
        body: `<h1><a href="/" style="text-decoration:none">CreatorStats</a></h1><p class="sub">Modrinth + CurseForge downloads for a creator.</p>
${form(name, cf)}
<div class="head uhead">${avatar ? `<img src="${esc(avatar)}" alt="">` : ""}<div><div class="uname">${esc(name)}</div><div class="totals"><div class="grand"><b>${fmt(s.total)}</b>total downloads</div>${s.stars != null ? `<div class="grand"><b>★ ${fmt(s.stars)}</b>total stars</div>` : ""}</div></div></div>
<div class="grid">${platformCard("mr", "Modrinth", s.mr)}${platformCard("cf", "CurseForge", s.cf)}</div>
<script>document.querySelector(".copy button")&&(document.querySelector(".copy button").onclick=async e=>{const b=e.currentTarget,u=b.dataset.url,t=b.textContent;
try{await navigator.clipboard.writeText(u)}catch{const a=document.createElement("textarea");a.value=u;document.body.append(a);a.select();document.execCommand("copy");a.remove()}
b.textContent="copied!";clearTimeout(b._t);b._t=setTimeout(()=>b.textContent=t,1500)})</script>`,
      }));
    }

    if (url.pathname === "/") {
      return send(200, page({
        title: "CreatorStats", cls: "home",
        og: `<meta property="og:site_name" content="CreatorStats"><meta property="og:title" content="CreatorStats"><meta property="og:description" content="Modrinth + CurseForge download stats for any creator."><meta name="theme-color" content="#1bd96a">`,
        body: `<h1>CreatorStats</h1><p class="sub">Enter a username to see Modrinth and CurseForge downloads and top projects.</p>${form()}${devPanel(originOf(req), peekCreator(EXAMPLE_USER))}`,
      }));
    }

    send(404, page({ title: "Not found", body: `<h1>Not found</h1><p><a href="/">Back</a></p>` }));
  } catch (e) {
    console.error(e);
    send(500, page({ title: "Error", body: `<h1>Something went wrong</h1><p class="sub">${esc(e.message)}</p><p><a href="/">Back</a></p>` }));
  }
}).listen(PORT, () => console.log(`CreatorStats on http://localhost:${PORT}${CF_API_KEY ? "" : "  (no CF_API_KEY: CurseForge stars disabled)"}`));
