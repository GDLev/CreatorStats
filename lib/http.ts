// JSON responses for the API and MCP routes: CORS, rate-limit and cache headers.
import { rateHeaders, type Limit } from "./rate-limit";
import type { Answer } from "./api";

export const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, X-Preview",
  "Access-Control-Expose-Headers": "X-Cache, Age, Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset",
};

export function json(status: number, body: unknown, { rl, headers = {} }: { rl?: Limit; headers?: Record<string, string> } = {}) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...(rl ? rateHeaders(rl) : {}), ...headers },
  });
}

// An API answer, with its cache headers when it came through the one-hour cache.
export const reply = (r: Answer, rl?: Limit) => json(r.status, r.body, {
  rl,
  headers: r.maxAge != null
    ? { "Cache-Control": `public, max-age=${r.maxAge}`, "X-Cache": r.hit ? "HIT" : "MISS", Age: String(r.age) }
    : { "Cache-Control": "no-store" },
});

export const preflight = () => new Response(null, { status: 204, headers: CORS });
