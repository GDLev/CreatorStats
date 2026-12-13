// /banner.png -> 1200x630 card for Discord and X embeds of the home page
import { ogHomeImage } from "@/lib/og";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const img = await ogHomeImage(req.headers.get("host") || "");
  return new Response(new Uint8Array(img), {
    headers: { "Content-Type": "image/png", "Content-Length": String(img.length), "Cache-Control": "public, max-age=600" },
  });
}
