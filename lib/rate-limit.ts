// Rate limits: a token bucket per client and surface (API, MCP), in memory. Each bucket holds `limit` requests
// and refills at `limit` per minute, so short bursts are fine and the long-run rate is `limit` a minute.
import { shared } from "./store";

export type Surface = "api" | "mcp";
export const RATE: Record<Surface, number> = {
  api: Math.max(1, Number(process.env.RATE_API) || 60),
  mcp: Math.max(1, Number(process.env.RATE_MCP) || 60),
};
const WINDOW = 60; // seconds to refill a bucket from empty
const BUCKETS_MAX = 50000;

export type Limit = { ok: boolean; limit: number; remaining: number; reset: number; retryAfter: number };

const buckets = shared("buckets", () => {
  const m = new Map<string, { tokens: number; t: number }>();
  // Drop buckets that have refilled: they hold nothing a fresh one would not.
  setInterval(() => {
    const now = Date.now();
    for (const [k, b] of m) {
      const limit = RATE[k.slice(0, 3) as Surface];
      if (b.tokens + (now - b.t) / 1000 * (limit / WINDOW) >= limit) m.delete(k);
    }
  }, 5 * 60 * 1000).unref();
  return m;
});

// The real client: Cloudflare puts it in CF-Connecting-IP; other proxies (and Next.js itself) in X-Forwarded-For.
export function clientIp(headers: Headers) {
  const cf = headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}

// Takes `cost` tokens. Seconds are whole.
export function rateLimit(kind: Surface, headers: Headers, cost = 1, now = Date.now()): Limit {
  const limit = RATE[kind], perSec = limit / WINDOW, key = kind + " " + clientIp(headers);
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= BUCKETS_MAX) buckets.delete(buckets.keys().next().value);
    b = { tokens: limit, t: now };
  } else buckets.delete(key); // re-inserted below, so the Map stays ordered by last use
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

export const secs = (n: number) => `${n} second${n === 1 ? "" : "s"}`;

export function rateHeaders(r: Limit): Record<string, string> {
  const h: Record<string, string> = { "X-RateLimit-Limit": String(r.limit), "X-RateLimit-Remaining": String(r.remaining), "X-RateLimit-Reset": String(r.reset) };
  if (!r.ok) h["Retry-After"] = String(r.retryAfter);
  return h;
}

export const tooManyBody = (r: Limit) => ({ error: `Too many requests. Try again in ${secs(r.retryAfter)}.`, retry_after: r.retryAfter, limit_per_minute: r.limit });
