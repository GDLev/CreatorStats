// Passes the requested address to the not-found pages of /u and /p, which Next.js renders without params.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  const h = new Headers(req.headers);
  h.set("x-cs-url", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.next({ request: { headers: h } });
}

export const config = { matcher: ["/u/:path+", "/p/:path+"] };
