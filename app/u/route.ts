// /u?name=X&cf=Y -> /u/X?cf=Y: the search form without JavaScript lands here.

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const name = (q.get("name") || "").trim(), cf = (q.get("cf") || "").trim();
  if (!name) return new Response(null, { status: 302, headers: { Location: "/" } });
  const out = new URLSearchParams();
  if (cf && cf !== name) out.set("cf", cf);
  if (q.has("animated")) out.set("animated", "");
  const qs = out.toString().replace(/animated=(&|$)/, "animated$1");
  return new Response(null, { status: 302, headers: { Location: `/u/${encodeURIComponent(name)}${qs ? "?" + qs : ""}` } });
}
