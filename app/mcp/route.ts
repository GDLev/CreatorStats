// MCP endpoint (docs: /docs/mcp). Each message in a request counts against the MCP rate limit.
import { rpc, rpcError } from "@/lib/mcp";
import { CORS, json, preflight } from "@/lib/http";
import { rateLimit, rateHeaders, secs } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const BODY_MAX = 64 * 1024;

export async function POST(req: Request) {
  let body;
  try {
    if (Number(req.headers.get("content-length") || 0) > BODY_MAX) throw Object.assign(new Error(), { status: 413 });
    const text = await req.text();
    if (text.length > BODY_MAX) throw Object.assign(new Error(), { status: 413 });
    body = JSON.parse(text);
  } catch (e) {
    return json(e.status || 400, rpcError(null, -32700, e.status ? "Request too large" : "Parse error"));
  }
  const batch = Array.isArray(body), msgs = batch ? body : [body];
  const rl = rateLimit("mcp", req.headers, Math.max(1, msgs.length));
  if (!rl.ok) {
    const err = m => rpcError(m && m.id, -32000, `Rate limit exceeded: ${rl.limit} messages a minute. Try again in ${secs(rl.retryAfter)}.`);
    return json(429, batch ? msgs.map(err) : err(body), { rl, headers: { "Cache-Control": "no-store" } });
  }
  const out = (await Promise.all(msgs.map(rpc))).filter(Boolean);
  if (!out.length) return new Response(null, { status: 202, headers: { ...CORS, ...rateHeaders(rl) } });
  return json(200, batch ? out : out[0], { rl, headers: { "Cache-Control": "no-store" } });
}

// A browser opening /mcp gets the docs; clients asking for an event stream are told there is none.
export function GET(req: Request) {
  if ((req.headers.get("accept") || "").includes("text/html")) return new Response(null, { status: 302, headers: { Location: "/docs/mcp" } });
  return json(405, rpcError(null, -32000, "This server answers POST only; it has no event stream."), { headers: { Allow: "POST, OPTIONS" } });
}

export const OPTIONS = preflight;
