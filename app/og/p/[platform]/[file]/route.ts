// /og/p/<mr|cf>/<ref>.png?cf=|mr=<twin|none>  -> project card (.webp = animated)
import { ogProjectImage } from "@/lib/og";
import { OTHER, type Platform } from "@/lib/platforms";

export const dynamic = "force-dynamic";
const notFound = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });

export async function GET(req: Request, { params }: { params: Promise<{ platform: string; file: string }> }) {
  const { platform, file } = await params;
  const m = file.match(/^(.+)\.(png|webp|gif)$/);
  if ((platform !== "mr" && platform !== "cf") || !m) return notFound();
  const pl = platform as Platform, ref = m[1].slice(0, 80), animated = m[2] !== "png";
  const q = new URL(req.url).searchParams, other = OTHER[pl];
  const otherRef = q.has(other) ? q.get(other).slice(0, 80) || "none" : undefined;
  let img: Buffer;
  try { img = await ogProjectImage(pl, ref, otherRef, animated, req.headers.get("host") || ""); }
  catch (e) { if (e.status === 404) return notFound(); throw e; }
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": animated ? "image/webp" : "image/png", "Content-Length": String(img.length), "Cache-Control": "public, max-age=600" },
  });
}
