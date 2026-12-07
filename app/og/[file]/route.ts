// /og/<name>.png?cf=…  -> 1200x630 stats card for Discord embeds
// /og/<name>.webp?cf=… -> animated version (old .gif links get the same animated WebP)
import { ogImage } from "@/lib/og";
import { stats } from "@/lib/platforms";
import { recordUser } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = (await params).file.match(/^(.+)\.(png|webp|gif)$/);
  if (!m) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  const name = m[1].slice(0, 64), animated = m[2] !== "png";
  const cf = (new URL(req.url).searchParams.get("cf") || name).slice(0, 64);
  const img = await ogImage(name, cf, animated, req.headers.get("host") || "");
  stats(name, cf).then(s => recordUser(name, cf, s, "embed")).catch(() => {}); // cached, so free
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": animated ? "image/webp" : "image/png", "Content-Length": String(img.length), "Cache-Control": "public, max-age=600" },
  });
}
