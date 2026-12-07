// The original JSON endpoint, /api/{username}?cf=…: the raw format the site uses internally. Shares the
// /api/v1 rate limit; new code should use /api/v1 (docs: /docs/api).
import { stats } from "@/lib/platforms";
import { recordUser } from "@/lib/users";
import { json } from "@/lib/http";
import { rateLimit, tooManyBody } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const rl = rateLimit("api", req.headers);
  if (!rl.ok) return json(429, tooManyBody(rl), { rl, headers: { "Cache-Control": "no-store" } });
  const name = (await params).name.slice(0, 64);
  const cf = (new URL(req.url).searchParams.get("cf") || name).slice(0, 64);
  const s = await stats(name, cf);
  recordUser(name, cf, s, "page");
  return new Response(JSON.stringify(s, null, 2), { headers: { "Content-Type": "application/json" } });
}
