// Shield-style SVG badges ("downloads | 117k") for READMEs and project pages. Drawn here, no external service.
// Text widths are estimated from Verdana 11px glyph widths, close enough that the text never spills out.

export type BadgeStyle = "flat" | "flat-square";
export const BADGE_COLORS = { all: "#2f9e6e", mr: "#1bb35a", cf: "#e5592e", grey: "#8b8794" } as const;

const NARROW = "ijl'|.,:;!", SEMI = "frtI()[] -/", WIDE = "mwMW%@", CAPS = /[A-Z]/, DIGIT = /\d/;
function textWidth(s: string) {
  let w = 0;
  for (const ch of s) {
    if (NARROW.includes(ch)) w += 3.6;
    else if (SEMI.includes(ch)) w += 4.6;
    else if (WIDE.includes(ch)) w += 10.6;
    else if (DIGIT.test(ch)) w += 7;
    else if (CAPS.test(ch)) w += 7.7;
    else w += 6.6;
  }
  return Math.ceil(w);
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 117183 -> "117k", 1234567 -> "1.2M": what fits in a badge.
export function compact(n: number) {
  if (n < 1000) return String(n);
  const [d, u] = n < 1e6 ? [1e3, "k"] : n < 1e9 ? [1e6, "M"] : [1e9, "B"];
  const v = n / d;
  return (v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v)).toString().replace(/\.0$/, "") + u;
}

export function badge(label: string, value: string, color: string, style: BadgeStyle = "flat") {
  const lw = textWidth(label) + 12, vw = textWidth(value) + 12, w = lw + vw, r = style === "flat-square" ? 0 : 3;
  const text = (s: string, x: number) =>
    `<text x="${x * 10}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)" textLength="${(textWidth(s)) * 10}">${esc(s)}</text>` +
    `<text x="${x * 10}" y="140" transform="scale(.1)" textLength="${(textWidth(s)) * 10}">${esc(s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${esc(label)}: ${esc(value)}">` +
    `<title>${esc(label)}: ${esc(value)}</title>` +
    (style === "flat" ? `<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>` : "") +
    `<clipPath id="r"><rect width="${w}" height="20" rx="${r}" fill="#fff"/></clipPath>` +
    `<g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#555"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/>` +
    (style === "flat" ? `<rect width="${w}" height="20" fill="url(#s)"/>` : "") + `</g>` +
    `<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">` +
    text(label, lw / 2) + text(value, lw + vw / 2) + `</g></svg>`;
}

// Options a badge address may carry: ?style=flat-square, ?label=…, ?metric=stars, ?format=full.
export type BadgeOptions = { style: BadgeStyle; label: string | null; metric: "downloads" | "stars"; full: boolean };
export function badgeOptions(q: URLSearchParams): BadgeOptions {
  return {
    style: q.get("style") === "flat-square" ? "flat-square" : "flat",
    label: q.get("label")?.slice(0, 40) || null,
    metric: q.get("metric") === "stars" ? "stars" : "downloads",
    full: q.get("format") === "full",
  };
}

export const badgeValue = (n: number | null | undefined, o: BadgeOptions) =>
  n == null ? "n/a" : (o.metric === "stars" ? "★ " : "") + (o.full ? n.toLocaleString("en-US") : compact(n));

// The response: SVG that GitHub's image proxy and browsers keep for `maxAge` seconds.
export const svgResponse = (svg: string, maxAge: number) => new Response(svg, {
  headers: {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": `public, max-age=${Math.max(60, maxAge)}, s-maxage=${Math.max(60, maxAge)}`,
    "Access-Control-Allow-Origin": "*",
  },
});
