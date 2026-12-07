// Public JSON API. GET /api/v1/creator/{username}?cf=…, GET /api/v1/project/{platform}/{id}?twin=…  (docs: /docs/api)
import { API_TTL, creator, project } from "@/lib/api";
import { json, reply, preflight } from "@/lib/http";
import { rateLimit, tooManyBody } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path?: string[] }> };

export async function GET(req: Request, { params }: Ctx) {
  const rl = rateLimit("api", req.headers);
  if (!rl.ok) return json(429, tooManyBody(rl), { rl, headers: { "Cache-Control": "no-store" } });
  const seg = (await params).path || [];
  const q = new URL(req.url).searchParams;
  if (!seg.length) return json(200, {
    docs: "/docs/api",
    endpoints: {
      creator: "/api/v1/creator/{username}?cf={curseforge_username}",
      project: "/api/v1/project/{modrinth|curseforge}/{id}?twin={id on the other platform|none}",
    },
    cache_seconds: API_TTL / 1000,
  }, { rl, headers: { "Cache-Control": "public, max-age=86400" } });
  // The home-page preview sends X-Preview, so half-typed names stay out of users.json.
  if (seg[0] === "creator" && seg.length === 2) return reply(await creator(seg[1], q.get("cf"), { record: req.headers.get("x-preview") !== "1" }), rl);
  if (seg[0] === "project" && seg.length === 3) return reply(await project(seg[1], seg[2], q.get("twin")), rl);
  return json(404, { error: "Unknown endpoint. See /docs/api." }, { rl });
}

export const HEAD = GET;
export const OPTIONS = preflight;
export const POST = () => json(405, { error: "Use GET." }, { headers: { Allow: "GET, OPTIONS" } });
