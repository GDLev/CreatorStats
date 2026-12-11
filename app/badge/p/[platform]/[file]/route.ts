// /badge/p/<mr|cf>/<project>.svg: one project's downloads as a README badge, summed across both platforms
// when the twin is named (?cf=<CurseForge id> on a Modrinth project, ?mr=<slug> on a CurseForge one).
import { project } from "@/lib/api";
import { segment } from "@/lib/route";
import { BADGE_COLORS, badge, badgeOptions, badgeValue, svgResponse } from "@/lib/badge";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ platform: string; file: string }> }) {
  const { platform, file } = await params, m = file.match(/^(.+)\.svg$/);
  const pl = ({ mr: "mr", modrinth: "mr", cf: "cf", curseforge: "cf" } as const)[platform.toLowerCase()];
  if (!m || !pl) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  const q = new URL(req.url).searchParams, o = badgeOptions(q), label = o.label || o.metric;
  const r = await project(pl, segment(m[1]), q.get(pl === "mr" ? "cf" : "mr"));
  if (r.status !== 200) {
    const value = r.status === 404 ? "not found" : "unavailable";
    return svgResponse(badge(label, value, BADGE_COLORS.grey, o.style), r.status === 404 ? 600 : 60);
  }
  const b = r.body, both = b.modrinth.found && b.curseforge.found;
  const n = o.metric === "stars" ? b.total_stars : b.total_downloads;
  return svgResponse(badge(label, badgeValue(n, o), both ? BADGE_COLORS.all : BADGE_COLORS[pl], o.style), r.maxAge ?? 600);
}
