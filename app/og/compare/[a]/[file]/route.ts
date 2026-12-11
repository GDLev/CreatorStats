// /og/compare/<a>/<b>.png?cfa=…&cfb=… -> 1200x630 "A vs B" card for Discord and X embeds of /compare/A/B
import { ogCompareImage } from "@/lib/og";
import { segment } from "@/lib/route";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ a: string; file: string }> }) {
  const p = await params, m = p.file.match(/^(.+)\.png$/);
  if (!m) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  const a = segment(p.a).slice(0, 64), b = segment(m[1]).slice(0, 64), q = new URL(req.url).searchParams;
  const img = await ogCompareImage(a, (q.get("cfa") || a).slice(0, 64), b, (q.get("cfb") || b).slice(0, 64), req.headers.get("host") || "");
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": "image/png", "Content-Length": String(img.length), "Cache-Control": "public, max-age=600" },
  });
}
