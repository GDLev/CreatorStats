// Answers a missing creator or project with a 404 that still carries the full page.
// Next.js 16 renders a page's notFound() only in the browser, so a crawler or Discord would get an empty page.
// Instead the pages render their own "not found" view, and this proxy looks the name up first (the lookup is
// cached, so the page reuses it) and sends that view with a 404.
import { NextResponse, type NextRequest } from "next/server";
import { OTHER, projectPair, stats, type Platform } from "@/lib/platforms";
import { segment } from "@/lib/route";
import { adminAllowed, adminEnabled } from "@/lib/admin";

const notFound = (req: NextRequest) => NextResponse.rewrite(req.nextUrl, { status: 404 });

async function missing(req: NextRequest): Promise<boolean | "route"> {
  const [, kind, a, b] = req.nextUrl.pathname.split("/"), q = req.nextUrl.searchParams;
  if (kind === "u") {
    const name = segment(a).slice(0, 64), cf = (q.get("cf") || name).slice(0, 64);
    const s = await stats(name, cf);
    return !s.mr.found && !s.cf.found && !s.mr.error && !s.cf.error;
  }
  if (a !== "mr" && a !== "cf") return "route"; // /p/xx/…: no such page at all
  const pl = a as Platform, twin = q.get(OTHER[pl]);
  const p = (await projectPair(pl, segment(b).slice(0, 80), twin != null ? twin.slice(0, 80) || "none" : undefined))[pl];
  return !p.found && !p.error;
}

export async function proxy(req: NextRequest) {
  // The owner's page: checked before anything else, client-side navigations included.
  if (req.nextUrl.pathname === "/admin") {
    if (!adminEnabled()) return NextResponse.rewrite(new URL("/_missing", req.url));
    if (!adminAllowed(req.headers.get("authorization")))
      return new NextResponse("Sign in to see this page.", {
        status: 401, headers: { "WWW-Authenticate": 'Basic realm="CreatorStats owner", charset="UTF-8"', "Cache-Control": "no-store" },
      });
    return NextResponse.next({ headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  }
  // Client-side navigations fetch the page data (RSC) instead: they keep a 200, or the router would reload the page.
  // (next.config.ts sets skipProxyUrlNormalize, or Next.js would hide this header from the proxy.)
  if (req.headers.has("rsc") || req.method !== "GET") return NextResponse.next();
  try {
    const m = await missing(req);
    if (m === "route") return NextResponse.rewrite(new URL("/_missing", req.url)); // the app's 404 page
    if (m) return notFound(req);
  } catch { /* lookup failed: let the page show its own error */ }
  return NextResponse.next();
}

export const config = { matcher: ["/u/:name", "/p/:platform/:ref", "/admin"] };
