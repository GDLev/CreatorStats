// /og/<name>.png?cf=…  -> 1200x630 stats card for Discord embeds (old .webp/.gif links redirect here)
import { ogImage } from "@/lib/og";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = (await params).file.match(/^(.+)\.(png|webp|gif)$/);
  if (!m) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  if (m[2] !== "png") { const u = new URL(req.url); return new Response(null, { status: 301, headers: { Location: u.pathname.replace(/\.\w+$/, ".png") + u.search } }); }
  const name = m[1].slice(0, 64);
  const cf = (new URL(req.url).searchParams.get("cf") || name).slice(0, 64);
  const img = await ogImage(name, cf, req.headers.get("host") || "");
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": "image/png", "Content-Length": String(img.length), "Cache-Control": "public, max-age=600" },
  });
}
