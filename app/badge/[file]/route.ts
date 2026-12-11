// /badge/<name>.svg: a creator's downloads as a README badge.
// ?cf=<CurseForge name>, ?platform=modrinth|curseforge for one platform only, plus the options in lib/badge.ts.
// Reads through the API's one-hour cache; a name nobody has gets a grey "not found" badge, not a broken image.
import { creator } from "@/lib/api";
import { segment } from "@/lib/route";
import { BADGE_COLORS, badge, badgeOptions, badgeValue, svgResponse } from "@/lib/badge";

export const dynamic = "force-dynamic";

const SIDE: Record<string, "modrinth" | "curseforge"> = { modrinth: "modrinth", mr: "modrinth", curseforge: "curseforge", cf: "curseforge" };

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = (await params).file.match(/^(.+)\.svg$/);
  if (!m) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  const q = new URL(req.url).searchParams, o = badgeOptions(q), side = SIDE[(q.get("platform") || "").toLowerCase()];
  const label = o.label || o.metric;
  const r = await creator(segment(m[1]), q.get("cf"), { record: false });
  if (r.status !== 200) {
    const value = r.status === 404 ? "not found" : "unavailable";
    return svgResponse(badge(label, value, BADGE_COLORS.grey, o.style), r.status === 404 ? 600 : 60);
  }
  const b = r.body, d = side ? b[side] : null;
  const n = side ? (d.found ? d[o.metric] : null) : (o.metric === "stars" ? b.total_stars : b.total_downloads);
  const color = side === "modrinth" ? BADGE_COLORS.mr : side === "curseforge" ? BADGE_COLORS.cf : BADGE_COLORS.all;
  return svgResponse(badge(label, badgeValue(n, o), color, o.style), r.maxAge ?? 600);
}
