// Site addresses built from names, shared by server pages and client components.
export const profilePath = (name: string, cf = "") =>
  `/u/${encodeURIComponent(name)}${cf && cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`;

// /compare/A/B, with each CurseForge name when it differs (?cfa=, ?cfb=). B may be missing: the page asks for it.
export function comparePath(a: string, cfa = "", b = "", cfb = "") {
  const q = new URLSearchParams();
  if (cfa && cfa !== a) q.set("cfa", cfa);
  if (b && cfb && cfb !== b) q.set("cfb", cfb);
  const qs = q.toString();
  return `/compare/${encodeURIComponent(a)}${b ? "/" + encodeURIComponent(b) : ""}${qs ? "?" + qs : ""}`;
}
