// Public JSON API (/api/v1/...) and MCP server (/mcp) for CreatorStats.
// Both read through one in-memory cache: an answer is kept for an hour, an answer where Modrinth or
// CurseForge could not be reached for a minute. Nothing is written to disk.

export const API_TTL = 60 * 60 * 1000;
const ERROR_TTL = 60 * 1000;
const API_MAX = 5000; // entries; the oldest are dropped first
const NAME_MAX = 64, REF_MAX = 80;

const PLATFORMS = { modrinth: "mr", mr: "mr", curseforge: "cf", cf: "cf" };
const LONG = { mr: "modrinth", cf: "curseforge" };

// ---------- one-hour cache ----------
// key -> { t: stored at, ttl, p: promise of the payload }. Requests that arrive while a lookup is running
// share it. Map order doubles as LRU order: a hit is moved to the end.
const cache = new Map();
function cachedLookup(key, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < hit.ttl) {
    cache.delete(key); cache.set(key, hit);
    return hit.p.then(v => ({ v, t: hit.t, ttl: hit.ttl, hit: true }));
  }
  const e = { t: Date.now(), ttl: API_TTL, p: null, v: undefined };
  e.p = fn().then(v => { if (v.transient) e.ttl = ERROR_TTL; e.v = v; return v; });
  e.p.catch(() => { if (cache.get(key) === e) cache.delete(key); });
  cache.set(key, e);
  while (cache.size > API_MAX) cache.delete(cache.keys().next().value);
  return e.p.then(v => ({ v, t: e.t, ttl: e.ttl, hit: false }));
}
setInterval(() => {
  const now = Date.now();
  for (const [k, e] of cache) if (now - e.t >= e.ttl) cache.delete(k);
}, 10 * 60 * 1000).unref();

export const cacheSize = () => cache.size;

// ---------- Rate limits ----------
// A token bucket per client and surface (API, MCP), in memory. Each bucket holds `limit` requests and refills
// at `limit` per minute, so short bursts are fine and the long-run rate is `limit` a minute.
export const RATE = {
  api: Math.max(1, Number(process.env.RATE_API) || 60),
  mcp: Math.max(1, Number(process.env.RATE_MCP) || 60),
};
const WINDOW = 60; // seconds to refill a bucket from empty
const BUCKETS_MAX = 50000;
const buckets = new Map();

// The real client: Cloudflare puts it in CF-Connecting-IP; other proxies in X-Forwarded-For.
export function clientIp(req) {
  const cf = req.headers["cf-connecting-ip"];
  if (cf) return String(cf).trim();
  const xff = req.headers["x-forwarded-for"];
  if (xff) return String(xff).split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

// Takes `cost` tokens. Returns { ok, limit, remaining, reset, retryAfter } (seconds, whole).
export function rateLimit(kind, req, cost = 1, now = Date.now()) {
  const limit = RATE[kind], perSec = limit / WINDOW, key = kind + " " + clientIp(req);
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= BUCKETS_MAX) buckets.delete(buckets.keys().next().value);
    b = { tokens: limit, t: now };
  } else buckets.delete(key); // re-insert below, so the Map stays ordered by last use
  b.tokens = Math.min(limit, b.tokens + (now - b.t) / 1000 * perSec); b.t = now;
  cost = Math.min(cost, limit);
  const ok = b.tokens >= cost;
  if (ok) b.tokens -= cost;
  buckets.set(key, b);
  return {
    ok, limit,
    remaining: Math.floor(b.tokens),
    reset: Math.ceil((limit - b.tokens) / perSec),
    retryAfter: ok ? 0 : Math.max(1, Math.ceil((cost - b.tokens) / perSec)),
  };
}
export const secs = n => `${n} second${n === 1 ? "" : "s"}`;
export function rateHeaders(r) {
  const h = { "X-RateLimit-Limit": String(r.limit), "X-RateLimit-Remaining": String(r.remaining), "X-RateLimit-Reset": String(r.reset) };
  if (!r.ok) h["Retry-After"] = String(r.retryAfter);
  return h;
}
// Drop buckets that have refilled: they hold nothing a fresh one would not.
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.tokens + (now - b.t) / 1000 * (RATE[k.slice(0, 3)] / WINDOW) >= RATE[k.slice(0, 3)]) buckets.delete(k);
}, 5 * 60 * 1000).unref();

// The finished cached answer for a key, or null when there is none (yet). Never waits.
function peek(key) {
  const e = cache.get(key);
  return e && e.v && Date.now() - e.t < e.ttl ? { v: e.v, t: e.t, ttl: e.ttl, hit: true } : null;
}

// ---------- payloads ----------
const creatorSide = d => d.found ? {
  found: true,
  username: d.username,
  profile_url: d.profile,
  avatar_url: d.avatar || null,
  downloads: d.total,
  stars: d.stars,
  star_label: d.starLabel,
  project_count: d.count,
  ...(d.partial ? { partial: true } : {}),
  top_projects: (d.top || []).map(p => ({ name: p.name, id: p.ref, url: p.url, icon_url: p.icon || null, downloads: p.downloads, stars: p.stars })),
} : { found: false, ...(d.error ? { error: "unreachable" } : {}) };

const projectSide = p => p.found ? {
  found: true,
  id: p.id,
  name: p.name,
  url: p.url,
  icon_url: p.icon || null,
  summary: p.summary || null,
  author: p.author,
  downloads: p.downloads,
  stars: p.stars,
  star_label: p.starLabel,
  version_count: p.versionCount,
  latest_versions: (p.versions || []).map(v => ({
    name: v.name, downloads: v.downloads, date: v.date, minecraft: v.mc || null, loaders: v.loaders || [], type: v.type || "release", url: v.url || null,
  })),
} : { found: false, ...(p.error ? { error: "unreachable" } : {}) };

export function createApi({ stats, projectPair, recordUser }) {
  // -> { status, body, transient }. status 200 / 404, or 502 when neither platform answered.
  // record: false for the home-page preview, so half-typed names stay out of users.json.
  async function creator(username, cfName, { record = true } = {}) {
    const name = String(username || "").trim().slice(0, NAME_MAX);
    const cf = String(cfName || "").trim().slice(0, NAME_MAX) || name;
    if (!name) return { status: 400, body: { error: "username is required" } };
    const r = await cachedLookup(`c:${name.toLowerCase()}:${cf.toLowerCase()}`, async () => {
      const s = await stats(name, cf);
      const transient = !!(s.mr.error || s.cf.error);
      if (!s.mr.found && !s.cf.found) return {
        status: transient ? 502 : 404, transient, s,
        body: { error: transient ? "Modrinth and CurseForge could not be reached. Try again in a minute." : `No creator named "${name}" on Modrinth or CurseForge.` },
      };
      return {
        status: 200, transient, s,
        body: {
          username: name,
          curseforge_username: cf,
          total_downloads: s.total,
          total_stars: s.stars,
          modrinth: creatorSide(s.mr),
          curseforge: creatorSide(s.cf),
          page_url: `/u/${encodeURIComponent(name)}${cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`,
        },
      };
    });
    if (r.v.s && record) recordUser(name, cf, r.v.s, "page");
    return withCache(r);
  }

  async function project(platform, id, twin) {
    const pl = PLATFORMS[String(platform || "").toLowerCase()];
    const ref = String(id || "").trim().slice(0, REF_MAX);
    if (!pl) return { status: 400, body: { error: "platform must be modrinth or curseforge" } };
    if (!ref) return { status: 400, body: { error: "id is required" } };
    const twinRef = twin == null || twin === "" ? undefined : String(twin).trim().slice(0, REF_MAX) || undefined;
    const r = await cachedLookup(`p:${pl}:${ref.toLowerCase()}:${String(twinRef ?? "").toLowerCase()}`, async () => {
      const pair = await projectPair(pl, ref, twinRef).catch(e => ({ [pl]: { found: false, error: e.message }, [pl === "mr" ? "cf" : "mr"]: { found: false } }));
      const main = pair[pl], other = pair[pl === "mr" ? "cf" : "mr"];
      if (!main.found) return {
        status: main.error ? 502 : 404, transient: !!main.error,
        body: { error: main.error ? `${pl === "mr" ? "Modrinth" : "CurseForge"} could not be reached. Try again in a minute.` : `No ${LONG[pl]} project "${ref}".` },
      };
      const both = [pair.mr, pair.cf].filter(p => p.found), starred = both.filter(p => p.stars != null);
      return {
        status: 200, transient: !!other.error,
        body: {
          name: main.name,
          total_downloads: both.reduce((s, p) => s + (p.downloads || 0), 0),
          total_stars: starred.length ? starred.reduce((s, p) => s + p.stars, 0) : null,
          modrinth: projectSide(pair.mr),
          curseforge: projectSide(pair.cf),
          page_url: `/p/${pl}/${encodeURIComponent(main.id)}`,
        },
      };
    });
    return withCache(r);
  }

  // Cached creator answer if there is one, without waiting; otherwise starts the lookup and returns null.
  function peekCreator(username) {
    const name = username.toLowerCase(), r = peek(`c:${name}:${name}`);
    if (r) return withCache(r);
    creator(username, "", { record: false }).catch(() => {});
    return null;
  }

  const withCache = r => {
    const expires = r.t + r.ttl;
    return {
      status: r.v.status, hit: r.hit, maxAge: Math.max(0, Math.round((expires - Date.now()) / 1000)), age: Math.round((Date.now() - r.t) / 1000),
      body: { ...r.v.body, cache: { cached_at: new Date(r.t).toISOString(), expires_at: new Date(expires).toISOString(), hit: r.hit } },
    };
  };

  // ---------- REST ----------
  const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, X-Preview",
    "Access-Control-Expose-Headers": "X-Cache, Age, Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset",
  };
  const json = (res, status, body, extra = {}) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS, ...(res.rl ? rateHeaders(res.rl) : {}), ...extra });
    res.end(JSON.stringify(body, null, 2));
  };
  const reply = (res, r) => json(res, r.status, r.body, r.maxAge != null
    ? { "Cache-Control": `public, max-age=${r.maxAge}`, "X-Cache": r.hit ? "HIT" : "MISS", Age: String(r.age) }
    : { "Cache-Control": "no-store" });

  const tooMany = (res, rl, body) => {
    res.rl = rl;
    json(res, 429, body || { error: `Too many requests. Try again in ${secs(rl.retryAfter)}.`, retry_after: rl.retryAfter, limit_per_minute: rl.limit }, { "Cache-Control": "no-store" });
  };

  // Returns true when it handled the request.
  async function handleApi(req, res, url) {
    const p = url.pathname.replace(/\/+$/, "");
    if (p !== "/api/v1" && !p.startsWith("/api/v1/")) return false;
    if (req.method === "OPTIONS") { res.writeHead(204, CORS); res.end(); return true; }
    if (req.method !== "GET" && req.method !== "HEAD") { json(res, 405, { error: "Use GET." }, { Allow: "GET, OPTIONS" }); return true; }
    const rl = rateLimit("api", req);
    if (!rl.ok) { tooMany(res, rl); return true; }
    res.rl = rl;
    if (p === "/api/v1") {
      json(res, 200, {
        docs: "/docs/api",
        endpoints: {
          creator: "/api/v1/creator/{username}?cf={curseforge_username}",
          project: "/api/v1/project/{modrinth|curseforge}/{id}?twin={id on the other platform|none}",
        },
        cache_seconds: API_TTL / 1000,
      }, { "Cache-Control": "public, max-age=86400" });
      return true;
    }
    const seg = p.slice("/api/v1/".length).split("/").map(s => { try { return decodeURIComponent(s); } catch { return s; } });
    if (seg[0] === "creator" && seg.length === 2) { reply(res, await creator(seg[1], url.searchParams.get("cf"), { record: req.headers["x-preview"] !== "1" })); return true; }
    if (seg[0] === "project" && seg.length === 3) { reply(res, await project(seg[1], seg[2], url.searchParams.get("twin"))); return true; }
    json(res, 404, { error: "Unknown endpoint. See /docs/api." });
    return true;
  }

  // ---------- MCP (Streamable HTTP, stateless, JSON responses) ----------
  const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
  const TOOLS = [
    {
      name: "get_creator_stats",
      title: "Creator stats",
      description: "Total downloads and stars for a Minecraft content creator on Modrinth and CurseForge, with their top projects on each. Results are cached for up to an hour.",
      inputSchema: {
        type: "object",
        properties: {
          username: { type: "string", description: "Username on Modrinth (also used for CurseForge unless curseforge_username is given)." },
          curseforge_username: { type: "string", description: "CurseForge username, when it differs from the Modrinth one." },
        },
        required: ["username"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, openWorldHint: true, idempotentHint: true },
    },
    {
      name: "get_project_stats",
      title: "Project stats",
      description: "Downloads and stars for one project (mod, modpack, resource pack…) on Modrinth and CurseForge, with downloads for its latest versions. The same project on the other platform is found by name unless twin_id is given. Results are cached for up to an hour.",
      inputSchema: {
        type: "object",
        properties: {
          platform: { type: "string", enum: ["modrinth", "curseforge"], description: "Platform the id belongs to." },
          id: { type: "string", description: "Modrinth slug or id, or numeric CurseForge project id." },
          twin_id: { type: "string", description: "Id of the same project on the other platform, or \"none\" to skip it." },
        },
        required: ["platform", "id"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true, openWorldHint: true, idempotentHint: true },
    },
  ];

  const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

  async function callTool(name, args = {}) {
    let r;
    if (name === "get_creator_stats") r = await creator(args.username, args.curseforge_username);
    else if (name === "get_project_stats") r = await project(args.platform, args.id, args.twin_id);
    else return null;
    const ok = r.status === 200;
    return {
      content: [{ type: "text", text: ok ? JSON.stringify(r.body, null, 2) : r.body.error }],
      ...(ok ? { structuredContent: r.body } : {}),
      isError: !ok,
    };
  }

  async function rpc(msg) {
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(msg?.id, -32600, "Invalid request");
    const isNote = msg.id === undefined;
    if (isNote) return null; // notifications/initialized, notifications/cancelled, ...
    const { id, method, params = {} } = msg;
    switch (method) {
      case "initialize":
        return { jsonrpc: "2.0", id, result: {
          protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "creatorstats", title: "CreatorStats", version: "1.1.0" },
          instructions: "Look up Modrinth and CurseForge download and star counts for Minecraft creators and their projects. Use get_creator_stats for a person, get_project_stats for a single project.",
        } };
      case "ping": return { jsonrpc: "2.0", id, result: {} };
      case "tools/list": return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
      case "tools/call": {
        const out = await callTool(params.name, params.arguments || {}).catch(e => ({ content: [{ type: "text", text: `Lookup failed: ${e.message}` }], isError: true }));
        return out ? { jsonrpc: "2.0", id, result: out } : rpcError(id, -32602, `Unknown tool: ${params.name}`);
      }
      default: return rpcError(id, -32601, `Method not found: ${method}`);
    }
  }

  async function readBody(req, limit = 64 * 1024) {
    let size = 0; const chunks = [];
    for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error("too large"), { status: 413 }); chunks.push(c); }
    return Buffer.concat(chunks).toString("utf8");
  }

  async function handleMcp(req, res, url) {
    if (url.pathname !== "/mcp" && url.pathname !== "/mcp/") return false;
    if (req.method === "OPTIONS") { res.writeHead(204, CORS); res.end(); return true; }
    if (req.method === "GET" && (req.headers.accept || "").includes("text/html")) { res.writeHead(302, { Location: "/docs/mcp" }); res.end(); return true; }
    if (req.method !== "POST") { json(res, 405, rpcError(null, -32000, "This server answers POST only; it has no event stream."), { Allow: "POST, OPTIONS" }); return true; }
    let body;
    try { body = JSON.parse(await readBody(req)); }
    catch (e) { json(res, e.status || 400, rpcError(null, -32700, e.status ? "Request too large" : "Parse error")); return true; }
    const batch = Array.isArray(body), msgs = batch ? body : [body];
    const rl = rateLimit("mcp", req, Math.max(1, msgs.length));
    if (!rl.ok) {
      const err = m => rpcError(m && m.id, -32000, `Rate limit exceeded: ${rl.limit} messages a minute. Try again in ${secs(rl.retryAfter)}.`);
      tooMany(res, rl, batch ? msgs.map(err) : err(body));
      return true;
    }
    res.rl = rl;
    const out = (await Promise.all(msgs.map(rpc))).filter(Boolean);
    if (!out.length) { res.writeHead(202, { ...CORS, ...rateHeaders(rl) }); res.end(); return true; }
    json(res, 200, batch ? out : out[0], { "Cache-Control": "no-store" });
    return true;
  }

  return { handleApi, handleMcp, peekCreator, TOOLS };
}
