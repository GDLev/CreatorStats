// Renders the 1200x630 stats card used as the Discord / OpenGraph image.
// Built as SVG, rasterised with resvg (Discord can't show SVG). Remote images are fetched and
// converted to PNG with sharp first, because resvg can't decode WebP (most Modrinth icons).
import { Resvg, renderAsync } from "@resvg/resvg-js";
import sharp from "sharp";
import path from "node:path";

const W = 1200, H = 630;
// Read from node_modules at run time (next start runs from the project folder).
const FONT_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules/@expo-google-fonts/inter/");
const FONTS = ["400Regular", "600SemiBold", "700Bold", "800ExtraBold"].map(w => FONT_DIR + `Inter_${w}.ttf`);

const C = { bg: "#121115", card: "#1b1a1f", line: "#2c2a32", ink: "#efedf2", mute: "#9a96a3", mr: "#1bd96a", cf: "#f16436" };

const LOGOS = {
  mr: "M12.252.004a11.78 11.768 0 0 0-8.92 3.73 11 10.999 0 0 0-2.17 3.11 11.37 11.359 0 0 0-1.16 5.169c0 1.42.17 2.5.6 3.77.24.759.77 1.899 1.17 2.529a12.3 12.298 0 0 0 8.85 5.639c.44.05 2.54.07 2.76.02.2-.04.22.1-.26-1.7l-.36-1.37-1.01-.06a8.5 8.489 0 0 1-5.18-1.8 5.34 5.34 0 0 1-1.3-1.26c0-.05.34-.28.74-.5a37.572 37.545 0 0 1 2.88-1.629c.03 0 .5.45 1.06.98l1 .97 2.07-.43 2.06-.43 1.47-1.47c.8-.8 1.48-1.5 1.48-1.52 0-.09-.42-1.63-.46-1.7-.04-.06-.2-.03-1.02.18-.53.13-1.2.3-1.45.4l-.48.15-.53.53-.53.53-.93.1-.93.07-.52-.5a2.7 2.7 0 0 1-.96-1.7l-.13-.6.43-.57c.68-.9.68-.9 1.46-1.1.4-.1.65-.2.83-.33.13-.099.65-.579 1.14-1.069l.9-.9-.7-.7-.7-.7-1.95.54c-1.07.3-1.96.53-1.97.53-.03 0-2.23 2.48-2.63 2.97l-.29.35.28 1.03c.16.56.3 1.16.31 1.34l.03.3-.34.23c-.37.23-2.22 1.3-2.84 1.63-.36.2-.37.2-.44.1-.08-.1-.23-.6-.32-1.03-.18-.86-.17-2.75.02-3.73a8.84 8.839 0 0 1 7.9-6.93c.43-.03.77-.08.78-.1.06-.17.5-2.999.47-3.039-.01-.02-.1-.02-.2-.03Zm3.68.67c-.2 0-.3.1-.37.38-.06.23-.46 2.42-.46 2.52 0 .04.1.11.22.16a8.51 8.499 0 0 1 2.99 2 8.38 8.379 0 0 1 2.16 3.449 6.9 6.9 0 0 1 .4 2.8c0 1.07 0 1.27-.1 1.73a9.37 9.369 0 0 1-1.76 3.769c-.32.4-.98 1.06-1.37 1.38-.38.32-1.54 1.1-1.7 1.14-.1.03-.1.06-.07.26.03.18.64 2.56.7 2.78l.06.06a12.07 12.058 0 0 0 7.27-9.4c.13-.77.13-2.58 0-3.4a11.96 11.948 0 0 0-5.73-8.578c-.7-.42-2.05-1.06-2.25-1.06Z",
  cf: "M18.326 9.2145S23.2261 8.4418 24 6.1882h-7.5066V4.4H0l2.0318 2.3576V9.173s5.1267-.2665 7.1098 1.2372c2.7146 2.516-3.053 5.917-3.053 5.917L5.0995 19.6c1.5465-1.4726 4.494-3.3775 9.8983-3.2857-2.0565.65-4.1245 1.6651-5.7344 3.2857h10.9248l-1.0288-3.2726s-7.918-4.6688-.8336-7.1127z",
};
// 24x24 decoration shapes, same family as the site background.
const SHAPES = [
  "M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.5l7.1-.6z",
  "M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.6 1.1 5.4 3 1.8-1.9 3.4-3 5.4-3 3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z",
  "M12 2c.6 5 2.9 8.4 10 10-7.1 1.6-9.4 5-10 10-.6-5-2.9-8.4-10-10 7.1-1.6 9.4-5 10-10z",
  "M10 3h4v8h4l-6 7-6-7h4zM5 19h14v2H5z",
];
const STAR = SHAPES[0], ARROW = SHAPES[3];

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = n => n == null ? "—" : n >= 1e9 ? +(n / 1e9).toFixed(2) + "B" : n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : n >= 1e3 ? +(n / 1e3).toFixed(1) + "K" : String(n);
const clip = (s, n) => (s = String(s ?? "")).length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
// Rough Inter text width (no shaping engine available before render). Good enough for placing icons next to numbers.
const textW = (s, size, bold = true) => [...String(s)].reduce((w, ch) =>
  w + (/[0-9]/.test(ch) ? .62 : ch === "." ? .28 : /[A-Z]/.test(ch) ? .7 : /[a-z]/.test(ch) ? .56 : ch === " " ? .27 : .6), 0) * size * (bold ? 1.04 : 1);

// Converted icons are cached briefly so the PNG and GIF cards (and repeat renders) don't refetch them.
const iconCache = new Map(), ICON_TTL = 30 * 60 * 1000;
async function toDataUri(url, size) {
  if (!url) return null;
  const key = size + "|" + url, hit = iconCache.get(key);
  if (hit && Date.now() - hit.t < ICON_TTL) return hit.v;
  const v = await fetchIcon(url, size);
  if (v) { if (iconCache.size > 500) iconCache.clear(); iconCache.set(key, { t: Date.now(), v }); }
  return v;
}

async function fetchIcon(url, size) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const png = await sharp(Buffer.from(await r.arrayBuffer())).resize(size, size, { fit: "cover" }).png().toBuffer();
    return "data:image/png;base64," + png.toString("base64");
  } catch { return null; }
}

// Seeded PRNG so each creator's card has a stable, unique sprinkle of shapes.
function rng(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507), h = Math.imul(h ^ (h >>> 13), 3266489909), (h ^= h >>> 16) >>> 0) / 4294967296);
}

function icon(path, x, y, size, fill, opacity = 1) {
  return `<path d="${path}" transform="translate(${x} ${y}) scale(${size / 24})" fill="${fill}" opacity="${opacity}"/>`;
}

function panel(key, label, d, x, y, w, h, imgs, opts = {}) {
  const accent = C[key], id = `p${key}`;
  let out = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22"/></clipPath>
<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.card}"/>
<rect x="${x}" y="${y}" width="${w}" height="5" fill="${accent}"/></g>
<rect x="${x + .5}" y="${y + .5}" width="${w - 1}" height="${h - 1}" rx="22" fill="none" stroke="${C.line}"/>
${icon(LOGOS[key], x + 26, y + 26, 28, accent)}
<text x="${x + 66}" y="${y + 49}" font-size="22" font-weight="800" letter-spacing="2" fill="${accent}">${label}</text>`;

  if (!d?.found) return out + `<text x="${x + 26}" y="${y + 120}" font-size="24" fill="${C.mute}">Not on ${label === "MODRINTH" ? "Modrinth" : "CurseForge"}</text>`;

  // header totals, right-aligned: [arrow] 100.4M   [star] 5.6K
  const R = x + w - 26, starTxt = short(d.stars), dlTxt = short(d.total);
  let cx = R;
  if (d.stars != null) {
    out += `<text x="${cx}" y="${y + 49}" text-anchor="end" font-size="24" font-weight="700" fill="${C.ink}">${starTxt}</text>`;
    cx -= textW(starTxt, 24) + 33; out += icon(STAR, cx, y + 30, 24, accent);
    cx -= 22;
  }
  out += `<text x="${cx}" y="${y + 49}" text-anchor="end" font-size="24" font-weight="700" fill="${C.ink}">${dlTxt}</text>`;
  out += icon(ARROW, cx - textW(dlTxt, 24) - 33, y + 30, 24, accent);

  // Project rows. Sizes scale with rowH so the same code draws the compact (3 rows) and big (5 rows) layouts.
  const { rows = 3, rowH = 54 } = opts, k = rowH / 54;
  const ic = Math.round(38 * k), nameSz = Math.round(22 * k), statSz = Math.round(19 * k), sic = Math.round(17 * k);
  // Version rows (project cards) have no icon; instead a thin bar under each shows downloads relative to the max.
  const maxDl = Math.max(1, ...d.top.slice(0, rows).map(p => p.downloads || 0));
  // Room for a row's name = from its left edge to the stats on the right (mirrors the stats layout below).
  const roomOf = p => {
    let rx = R;
    if (p.stars != null) rx -= textW(short(p.stars), statSz, false) + sic + 9 + 16 * k;
    return rx - textW(short(p.downloads), statSz, false) - sic - 10 - 18 * k - (p.noIcon ? x + 26 : x + 40 + ic);
  };
  // One name size for the whole panel: shrink so long names fit (down to 75%), the rest gets an ellipsis.
  const rowNameSz = Math.max(Math.round(nameSz * .75), Math.min(nameSz,
    ...d.top.slice(0, rows).map(p => Math.floor(nameSz * roomOf(p) / Math.max(1, textW(p.name, nameSz))))));
  d.top.slice(0, rows).forEach((p, i) => {
    const top = y + 74 + i * rowH, cy = top + rowH / 2, img = imgs.get(p.icon), cid = `${id}i${i}`;
    out += `<line x1="${x + 26}" y1="${top}" x2="${x + w - 26}" y2="${top}" stroke="${C.line}"/>`;
    // Stats first (right-aligned), so the name can use all the room left of them.
    const st = short(p.stars), dl = short(p.downloads);
    let rx = R;
    if (p.stars != null) {
      out += `<text x="${rx}" y="${cy + statSz * .36}" text-anchor="end" font-size="${statSz}" fill="${C.mute}">${st}</text>`;
      rx -= textW(st, statSz, false) + sic + 9; out += icon(STAR, rx, cy - sic / 2 - 1, sic, C.mute, .8);
      rx -= 16 * k;
    }
    out += `<text x="${rx}" y="${cy + statSz * .36}" text-anchor="end" font-size="${statSz}" fill="${C.mute}">${dl}</text>`;
    const statsLeft = rx - textW(dl, statSz, false) - sic - 10;
    out += icon(ARROW, statsLeft, cy - sic / 2 - 1, sic, C.mute, .8);

    // Name: fit the width up to the stats at the panel-wide size, then cut with an ellipsis if still too long.
    const nx = p.noIcon ? x + 26 : x + 40 + ic, room = roomOf(p);
    const sz = rowNameSz;
    let shown = p.name;
    for (let n = shown.length; textW(shown, sz) > room && n > 4; n--) shown = clip(p.name, n);
    if (p.noIcon) {
      const bw = (w - 52) * .62, bh = Math.max(3, Math.round(4 * k)), by = top + rowH - bh - Math.round(9 * k);
      out += `<rect x="${x + 26}" y="${by}" width="${bw}" height="${bh}" rx="${bh / 2}" fill="${C.line}"/>`;
      out += `<rect x="${x + 26}" y="${by}" width="${Math.max(bh, bw * (p.downloads || 0) / maxDl).toFixed(1)}" height="${bh}" rx="${bh / 2}" fill="${accent}" opacity=".85"/>`;
      out += `<text x="${nx}" y="${cy + sz * .36 - 5 * k}" font-size="${sz}" font-weight="600" fill="${C.ink}">${esc(shown)}</text>`;
    } else {
      out += `<clipPath id="${cid}"><rect x="${x + 26}" y="${cy - ic / 2}" width="${ic}" height="${ic}" rx="${ic * .24}"/></clipPath><rect x="${x + 26}" y="${cy - ic / 2}" width="${ic}" height="${ic}" rx="${ic * .24}" fill="${C.line}"/>`;
      if (img) out += `<image x="${x + 26}" y="${cy - ic / 2}" width="${ic}" height="${ic}" href="${img}" clip-path="url(#${cid})" preserveAspectRatio="xMidYMid slice"/>`;
      out += `<text x="${nx}" y="${cy + sz * .36}" font-size="${sz}" font-weight="600" fill="${C.ink}">${esc(shown)}</text>`;
    }
  });
  return out;
}

// Background sprinkle of shapes, seeded per creator. Each shape gets its own motion parameters
// so the animated card can loop seamlessly (all motion is periodic in t ∈ [0, 1)).
function makeShapes(name, count) {
  const rand = rng(name.toLowerCase());
  return Array.from({ length: count }, () => ({
    x: rand() * W, y: rand() * H, size: 14 + rand() * 22, k: Math.floor(rand() * SHAPES.length),
    col: rand() < .5 ? C.mr : rand() < .7 ? C.cf : C.mute, rot: (rand() - .5) * 40, op: .1 + rand() * .14,
    ph: rand(), amp: 6 + rand() * 12, spin: 8 + rand() * 18, tw: 1 + Math.floor(rand() * 2),
  }));
}

function shapesSvg(shapes, t = null) {
  const TAU = Math.PI * 2;
  return shapes.map(p => {
    let { x, y, rot, op } = p, sc = p.size / 24;
    if (t != null) {
      const a = TAU * (t + p.ph);
      x += Math.cos(a) * p.amp * .5; y += Math.sin(a) * p.amp;          // gentle orbit / bob
      rot += Math.sin(a + 1.3) * p.spin;                                 // sway
      op = Math.max(.04, op + .08 + Math.sin(TAU * (t * p.tw + p.ph)) * .1); // twinkle, a bit brighter than the still card
      sc *= 1 + Math.sin(TAU * (t * p.tw + p.ph * 2)) * .12;              // breathe
    }
    return `<path d="${SHAPES[p.k]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)}) translate(-12 -12)" fill="${p.col}" opacity="${op.toFixed(2)}"/>`;
  }).join("");
}

const BG_DEFS = `<radialGradient id="g1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(80 -40) scale(760 520)"><stop stop-color="${C.mr}" stop-opacity=".22"/><stop offset="1" stop-color="${C.mr}" stop-opacity="0"/></radialGradient>
<radialGradient id="g2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1180 680) scale(760 520)"><stop stop-color="${C.cf}" stop-opacity=".2"/><stop offset="1" stop-color="${C.cf}" stop-opacity="0"/></radialGradient>`;
const BG = `<rect width="${W}" height="${H}" fill="${C.bg}"/><rect width="${W}" height="${H}" fill="url(#g1)"/><rect width="${W}" height="${H}" fill="url(#g2)"/>`;
const RESVG_OPTS = { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Inter" } };
const svgDoc = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter"><defs>${defs}</defs>${body}</svg>`;
const raster = svg => new Resvg(svg, RESVG_OPTS).render().asPng();
// Text-free frames skip font loading (it dominates resvg's per-instance cost), stay as raw RGBA,
// and render on libuv worker threads so frames are drawn in parallel.
const rasterRaw = async svg => (await renderAsync(svg, { font: { loadSystemFonts: false } })).pixels;

// Returns a PNG, or with { animated: true } a looping GIF that shows one platform at a time
// (progress bar, then a slide+fade switch) over floating, twinkling background shapes.
export async function renderCard(name, s, siteHost, { animated = false, progressBar = true } = {}) {
  const n = animated ? 5 : 3;
  // s.avatar overrides the Modrinth avatar (project cards pass the project icon).
  const av = s.avatar !== undefined ? s.avatar : s.mr.avatar;
  const urls = [av, ...(s.mr.top || []).slice(0, n).map(p => p.icon), ...(s.cf.top || []).slice(0, n).map(p => p.icon)].filter(Boolean);
  const imgs = new Map(await Promise.all([...new Set(urls)].map(async u => [u, await toDataUri(u, u === av ? 240 : 80)])));
  const avatar = imgs.get(av);
  const shapes = makeShapes(name, animated ? 34 : 26);

  // Left column: identity + grand totals.
  // Name: shrink the font to fit the left column (down to 30 px), and only then cut it with an ellipsis.
  const L = 64, NAME_W = 410, nameW = (t, sz) => textW(t, sz) - [...t].length; // -1px/char: letter-spacing
  const nameSize = Math.max(30, Math.min(58, Math.floor(58 * NAME_W / Math.max(1, nameW(name, 58)))));
  let shownName = name;
  for (let n = name.length; nameW(shownName, nameSize) > NAME_W && n > 4; n--) shownName = clip(name, n);
  const dl = short(s.total), st = short(s.stars);
  const left = `
<clipPath id="av"><rect x="${L}" y="64" width="120" height="120" rx="28"/></clipPath>
<rect x="${L}" y="64" width="120" height="120" rx="28" fill="${C.card}" stroke="${C.line}"/>
${avatar ? `<image x="${L}" y="64" width="120" height="120" href="${avatar}" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
    : `<text x="${L + 60}" y="${64 + 80}" text-anchor="middle" font-size="60" font-weight="800" fill="${C.mute}">${esc(name[0]?.toUpperCase() || "?")}</text>`}
<text x="${L}" y="${238 + nameSize * .1}" font-size="${nameSize}" font-weight="800" letter-spacing="-1" fill="${C.ink}">${esc(shownName)}</text>
<text x="${L}" y="318" font-size="18" font-weight="700" letter-spacing="3" fill="${C.mute}">TOTAL DOWNLOADS</text>
<text x="${L}" y="396" font-size="80" font-weight="800" letter-spacing="-2" fill="${C.ink}">${dl}</text>
${s.stars != null ? `<text x="${L}" y="456" font-size="18" font-weight="700" letter-spacing="3" fill="${C.mute}">TOTAL STARS</text>
${icon(STAR, L - 3, 474, 66, "url(#starg)")}
<text x="${L + 80}" y="534" font-size="80" font-weight="800" letter-spacing="-2" fill="${C.ink}">${st}</text>` : ""}
<text x="${L}" y="588" font-size="20" font-weight="700" fill="${C.ink}" opacity=".85">CreatorStats</text>
<text x="${L + 132}" y="588" font-size="20" fill="#6c6875">${esc(siteHost ? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(siteHost) ? "http://" : "https://") + siteHost : "")}</text>`;

  const PX = 500, PW = W - PX - 56;
  const contentDefs = `<linearGradient id="starg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd84d"/><stop offset="1" stop-color="#ff9f2e"/></linearGradient>`;
  const content = `${left}
${panel("mr", "MODRINTH", s.mr, PX, 56, PW, 246, imgs)}
${panel("cf", "CURSEFORGE", s.cf, PX, 328, PW, 246, imgs)}`;

  if (!animated) return raster(svgDoc(BG_DEFS + contentDefs, BG + shapesSvg(shapes) + content));

  // ---- Animated: one platform at a time, big panel with a progress bar, then a slide+fade switch. ----
  // Expensive text is rasterised once (left column layer + one big panel image per platform);
  // each frame only draws the background shapes and places the panel images, without fonts.
  const PY = 56, PH = H - PY - 56;
  const shows = [["mr", "MODRINTH", s.mr], ["cf", "CURSEFORGE", s.cf]].filter(([, , d]) => d?.found);
  if (!shows.length) shows.push(["mr", "MODRINTH", s.mr]);
  const panelImgs = shows.map(([k, label, d]) => "data:image/png;base64," + raster(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="${PX} ${PY} ${PW} ${PH}" font-family="Inter">${panel(k, label, d, PX, PY, PW, PH, imgs, { rows: 5, rowH: 72 })}</svg>`).toString("base64"));
  const leftLayer = raster(svgDoc(contentDefs, left));

  const BAR_Y = PY + PH - 34, BAR_X = PX + 26, BAR_W = PW - 52;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const place = (i, x, opacity, progress) => opacity <= 0 ? "" :
    `<g opacity="${opacity.toFixed(3)}" transform="translate(${((x - 1) * PW).toFixed(1)} 0)">
<image x="${PX}" y="${PY}" width="${PW}" height="${PH}" href="${panelImgs[i]}"/>
${progress == null ? "" : `<rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="4" rx="2" fill="${C.line}"/>
<rect x="${BAR_X}" y="${BAR_Y}" width="${(BAR_W * progress).toFixed(1)}" height="4" rx="2" fill="${C[shows[i][0]]}"/>`}</g>`;

  // Paints the bar fill (anti-aliased end, softened pill corners) over the track already in the frame.
  // (stride/ox/oy let it paint into a cropped bar strip as well as a full frame)
  const paintBar = (buf, p, hex, stride = W, ox = BAR_X, oy = BAR_Y) => {
    const rgb = [1, 3, 5].map(o => parseInt(hex.slice(o, o + 2), 16)), w = BAR_W * p, end = Math.ceil(w);
    for (let y = 0; y < 4; y++) for (let x = 0; x < end; x++) {
      let a = Math.min(1, w - x);
      if ((y === 0 || y === 3) && (x === 0 || x === end - 1)) a *= .35; // round-ish caps
      const o = ((oy + y) * stride + ox + x) * 4;
      for (let c = 0; c < 3; c++) buf[o + c] = Math.round(buf[o + c] * (1 - a) + rgb[c] * a);
    }
    return buf;
  };

  // Timeline: per platform HOLD frames (bar fills), then TRANS frames (out: 1→0 opacity, slide 0→+20% x;
  // in: 0→1 opacity, slide -20%→0 x). A single platform just loops its hold with no bar.
  // During the hold the background is drawn every 80 ms but the bar advances every 20 ms (50 fps): each
  // background frame is reused for SUB bar steps, with the bar painted straight into the raw pixels.
  const HOLD = 45, HOLD_MS = 80, SUB = 4, TRANS = 20, TRANS_MS = 20; // 3.6 s per platform + 0.4 s switch at 50 fps
  const plan = []; // { ms, layers: [[platformIndex, x, opacity, progress|null], ...], bars?, color? }
  const multi = shows.length > 1;
  shows.forEach((_, i) => {
    for (let j = 0; j < HOLD; j++) plan.push(multi && progressBar
      ? { ms: HOLD_MS, layers: [[i, 1, 1, 0]], color: C[shows[i][0]], bars: Array.from({ length: SUB }, (_, k) => (j * SUB + k + 1) / (HOLD * SUB)) }
      : { ms: HOLD_MS, layers: [[i, 1, 1, null]] });
    if (!multi) return;
    const n = (i + 1) % shows.length;
    for (let j = 1; j <= TRANS; j++) {
      const e = ease(j / TRANS);
      plan.push({ ms: TRANS_MS, layers: [[i, 1 + .2 * e, 1 - e, progressBar ? 1 : null], [n, .8 + .2 * e, e, progressBar ? 0 : null]] });
    }
  });
  const total = plan.reduce((a, f) => a + f.ms, 0);
  let at = 0;
  const extras = []; // per full frame: tiny bar-only frames inserted after it
  const frames = await Promise.all(plan.map(async (f, idx) => {
    const t = at / total; at += f.ms;
    // shapes complete 2 cycles per loop so the motion stays lively over the longer timeline
    const svg = svgDoc(BG_DEFS, BG + shapesSvg(shapes, (t * 2) % 1) + f.layers.map(l => place(...l)).join(""));
    const base = roundCorners(await sharp(await rasterRaw(svg), { raw: { width: W, height: H, channels: 4 } })
      .composite([{ input: leftLayer }]).raw().toBuffer());
    if (!f.bars) return base;
    // The full frame carries the first bar step; later steps only redraw the 4px bar strip (lossless).
    extras[idx] = await Promise.all(f.bars.slice(1).map(async p => {
      const strip = paintBar(cropStrip(base, BAR_X, BAR_Y, BAR_W, 4), p, f.color, BAR_W, 0, 0);
      const still = await sharp(strip, { raw: { width: BAR_W, height: 4, channels: 4 } })
        .removeAlpha().webp({ lossless: true, effort: 0 }).toBuffer();
      return anmf(BAR_X, BAR_Y, BAR_W, 4, HOLD_MS / SUB, riffChunks(still).filter(c => c.id === "VP8L"));
    }));
    return paintBar(base, f.bars[0], f.color);
  }));
  const delays = plan.map(f => f.bars ? HOLD_MS / SUB : f.ms);
  // Encoding is the slow part and single-threaded per call, so encode chunks of frames in parallel and join
  // them at the RIFF level. Frames stay raw RGBA, stacked with pageHeight (no per-frame PNG encode/decode).
  const CHUNKS = Math.min(4, frames.length), per = Math.ceil(frames.length / CHUNKS);
  const parts = await Promise.all(Array.from({ length: CHUNKS }, (_, c) => {
    const part = frames.slice(c * per, (c + 1) * per);
    return part.length && sharp(Buffer.concat(part), { raw: { width: W, height: H * part.length, channels: 4, pageHeight: H } })
      .webp({ delay: delays.slice(c * per, (c + 1) * per), loop: 0, quality: 82, effort: 1, smartSubsample: true })
      .toBuffer();
  }));
  return joinWebps(parts.filter(Boolean), extras);
}

// ---- Minimal animated-WebP (RIFF) assembly: joins chunk encodes and inserts the 50 fps bar frames ----
// Makes the frame's outer corners transparent (anti-aliased quarter circles of radius r).
const CORNER_R = 24;
const cornerAlpha = Array.from({ length: CORNER_R * CORNER_R }, (_, i) => {
  const dx = CORNER_R - (i % CORNER_R) - .5, dy = CORNER_R - Math.floor(i / CORNER_R) - .5;
  return Math.max(0, Math.min(1, CORNER_R - Math.hypot(dx, dy) + .5));
});
function roundCorners(buf, r = CORNER_R) {
  for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) {
    const a = cornerAlpha[y * r + x];
    if (a >= 1) continue;
    for (const [px, py] of [[x, y], [W - 1 - x, y], [x, H - 1 - y], [W - 1 - x, H - 1 - y]]) {
      const o = (py * W + px) * 4 + 3;
      buf[o] = Math.round(buf[o] * a);
    }
  }
  return buf;
}

const cropStrip = (buf, x0, y0, w, h) => {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) buf.copy(out, y * w * 4, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x0 + w) * 4);
  return out;
};

// Splits a RIFF/WEBP file into its top-level chunks: { id, data, raw (header + data + pad) }.
function riffChunks(buf) {
  const out = [];
  for (let p = 12; p + 8 <= buf.length;) {
    const id = buf.toString("latin1", p, p + 4), size = buf.readUInt32LE(p + 4), end = p + 8 + size + (size & 1);
    out.push({ id, data: buf.subarray(p + 8, p + 8 + size), raw: buf.subarray(p, end) });
    p = end;
  }
  return out;
}

const chunk = (id, data) => {
  const head = Buffer.alloc(8); head.write(id, 0, "latin1"); head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data, data.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]);
};
const u24 = v => Buffer.from([v & 255, (v >> 8) & 255, (v >> 16) & 255]);

// One animation frame at (x, y) (both even), drawn without blending and left in place afterwards.
const anmf = (x, y, w, h, ms, frameChunks) => chunk("ANMF", Buffer.concat([
  u24(x / 2), u24(y / 2), u24(w - 1), u24(h - 1), u24(Math.round(ms)), Buffer.from([0b10]),
  ...frameChunks.map(c => c.raw),
]));

// Joins separately encoded animated WebPs (same canvas) into one; extras[k] are inserted after the k-th frame.
function joinWebps(files, extras) {
  const all = files.map(riffChunks);
  const vp8x = Buffer.from(all[0].find(c => c.id === "VP8X").data);
  vp8x[0] = all.reduce((f, cs) => f | cs.find(c => c.id === "VP8X").data[0], 0) | 0x02; // animation flag
  const body = [chunk("VP8X", vp8x), all[0].find(c => c.id === "ANIM").raw];
  let k = 0;
  for (const cs of all) for (const c of cs) {
    if (c.id !== "ANMF") continue;
    body.push(c.raw, ...(extras[k++] || []));
  }
  const data = Buffer.concat([Buffer.from("WEBP", "latin1"), ...body]);
  const head = Buffer.alloc(8); head.write("RIFF", 0, "latin1"); head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data]);
}

// ---- Compare card: two creators side by side (/compare/A/B), a still PNG ----
// a / b: { name, s } with s as for renderCard, or s = null when nobody has that name.
const CA = "#7b93ff", CB = "#f06595";
export async function renderCompareCard(a, b, siteHost) {
  const avs = [a, b].map(x => x.s?.mr?.avatar || null);
  const imgs = await Promise.all(avs.map(u => toDataUri(u, 240)));
  const shapes = makeShapes(a.name + "|" + b.name, 26);
  const L = 64, R = W - 64, AV = 120, NAME_W = 430;
  const fit = t => Math.max(28, Math.min(54, Math.floor(54 * NAME_W / Math.max(1, textW(t, 54) - [...t].length))));
  const shown = (t, sz) => { let s = t; for (let n = t.length; textW(s, sz) - [...s].length > NAME_W && n > 4; n--) s = clip(t, n); return s; };
  const ta = a.s ? a.s.total : 0, tb = b.s ? b.s.total : 0;

  const person = (x, img, k, right) => {
    const col = k === "a" ? CA : CB, ax = right ? R - AV : L, anchor = right ? "end" : "start", tx = right ? R : L;
    const sz = fit(x.name), nm = shown(x.name, sz);
    const s = x.s, mr = s?.mr?.found ? s.mr.total : null, cf = s?.cf?.found ? s.cf.total : null;
    const plat = (logo, c, v, i) => {
      if (v == null) return "";
      const label = short(v), w = 26 + 8 + textW(label, 26), y = 520 + i * 0;
      const off = i === 0 ? 0 : (mr != null ? 26 + 8 + textW(short(mr), 26) + 30 : 0);
      const x0 = right ? R - off - w : L + off;
      return `${icon(logo, x0, y - 22, 26, c)}<text x="${x0 + 34}" y="${y}" font-size="26" font-weight="700" fill="${C.ink}">${label}</text>`;
    };
    return `
<clipPath id="av${k}"><rect x="${ax}" y="64" width="${AV}" height="${AV}" rx="28"/></clipPath>
<rect x="${ax - 3}" y="61" width="${AV + 6}" height="${AV + 6}" rx="31" fill="none" stroke="${col}" stroke-width="3"/>
<rect x="${ax}" y="64" width="${AV}" height="${AV}" rx="28" fill="${C.card}"/>
${img ? `<image x="${ax}" y="64" width="${AV}" height="${AV}" href="${img}" clip-path="url(#av${k})" preserveAspectRatio="xMidYMid slice"/>`
      : `<text x="${ax + AV / 2}" y="144" text-anchor="middle" font-size="60" font-weight="800" fill="${C.mute}">${esc(x.name[0]?.toUpperCase() || "?")}</text>`}
<text x="${tx}" y="${238 + sz * .1}" text-anchor="${anchor}" font-size="${sz}" font-weight="800" letter-spacing="-1" fill="${C.ink}">${esc(nm)}</text>
<text x="${tx}" y="${s ? 336 : 326}" text-anchor="${anchor}" font-size="${s ? 72 : 40}" font-weight="800" letter-spacing="-2" fill="${s ? col : C.mute}">${s ? short(s.total) : "Not found"}</text>
<text x="${tx}" y="370" text-anchor="${anchor}" font-size="18" font-weight="600" fill="${C.mute}">${s ? "downloads" : ""}</text>
${plat(LOGOS.mr, C.mr, mr, 0)}${plat(LOGOS.cf, C.cf, cf, 1)}`;
  };

  // Share of all downloads, when both were found.
  let bar = "";
  if (ta > 0 && tb > 0) {
    const share = ta / (ta + tb), BW = R - L, wa = Math.max(10, Math.min(BW - 10, BW * share));
    const pct = v => v > 0 && v < .005 ? "<1%" : v < 1 && v > .995 ? ">99%" : Math.round(v * 100) + "%";
    bar = `<clipPath id="bar"><rect x="${L}" y="420" width="${BW}" height="18" rx="9"/></clipPath>
<g clip-path="url(#bar)"><rect x="${L}" y="420" width="${wa}" height="18" fill="${CA}"/><rect x="${L + wa + 3}" y="420" width="${BW - wa - 3}" height="18" fill="${CB}"/></g>
<text x="${L}" y="472" font-size="22" font-weight="700" fill="${CA}">${esc(pct(share))}</text>
<text x="${R}" y="472" text-anchor="end" font-size="22" font-weight="700" fill="${CB}">${esc(pct(1 - share))}</text>
<text x="${W / 2}" y="472" text-anchor="middle" font-size="18" font-weight="600" fill="${C.mute}">share of downloads</text>`;
  }

  // A big "VS" between the two avatars, no frame.
  const vs = `<text x="${W / 2}" y="168" text-anchor="middle" font-size="120" font-weight="800" letter-spacing="-4" fill="${C.ink}" opacity=".9">VS</text>`;
  const foot = `<text x="${L}" y="596" font-size="20" font-weight="700" fill="${C.ink}" opacity=".85">CreatorStats</text>
<text x="${L + 132}" y="596" font-size="20" fill="#6c6875">${esc(siteHost ? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(siteHost) ? "http://" : "https://") + siteHost : "")}</text>`;

  return raster(svgDoc(BG_DEFS, BG + shapesSvg(shapes) + vs + person(a, imgs[0], "a", false) + person(b, imgs[1], "b", true) + bar + foot));
}

// The home page's card: the name and what the site does on the left, and a small live stats card of the
// example creator on the right, drawn like a profile.
export async function renderHomeCard(name, s, siteHost) {
  const L = 64, TW = 600;
  const title = "CreatorStats", tsz = Math.min(96, Math.floor(96 * TW / textW(title, 96)));
  const shapes = makeShapes("creatorstats-home", 24);
  const left = `
<text x="${L}" y="228" font-size="${tsz}" font-weight="800" letter-spacing="-3" fill="${C.ink}">${title}</text>
<text x="${L}" y="300" font-size="34" font-weight="600" fill="${C.ink}" opacity=".92">Modrinth + CurseForge downloads</text>
<text x="${L}" y="344" font-size="34" font-weight="600" fill="${C.ink}" opacity=".92">for any Minecraft creator.</text>
<text x="${L}" y="420" font-size="24" fill="${C.mute}">Profiles, comparisons, README badges,</text>
<text x="${L}" y="454" font-size="24" fill="${C.mute}">a free JSON API and an MCP server.</text>`;

  // Live example card
  const X = 744, Y = 128, CW = 392, CH = 372, P = 32;
  const mr = s?.mr?.found ? s.mr.total : 0, cf = s?.cf?.found ? s.cf.total : 0, tot = s ? s.total : 0;
  const img = await toDataUri(s?.mr?.avatar || null, 160);
  const BW = CW - 2 * P, wm = tot ? Math.max(8, Math.min(BW - 8, BW * mr / tot)) : BW / 2;
  const row = (logo, col, label, v, y) => `${icon(logo, X + P, y - 22, 28, col)}
<text x="${X + P + 40}" y="${y}" font-size="22" font-weight="600" fill="${C.mute}">${label}</text>
<text x="${X + CW - P}" y="${y}" text-anchor="end" font-size="26" font-weight="700" fill="${C.ink}">${short(v)}</text>`;
  const card = `
<rect x="${X}" y="${Y}" width="${CW}" height="${CH}" rx="26" fill="${C.card}" stroke="${C.line}" stroke-width="2"/>
<clipPath id="hav"><rect x="${X + P}" y="${Y + P}" width="64" height="64" rx="16"/></clipPath>
<rect x="${X + P}" y="${Y + P}" width="64" height="64" rx="16" fill="${C.line}"/>
${img ? `<image x="${X + P}" y="${Y + P}" width="64" height="64" href="${img}" clip-path="url(#hav)" preserveAspectRatio="xMidYMid slice"/>` : ""}
<text x="${X + P + 84}" y="${Y + P + 44}" font-size="34" font-weight="800" letter-spacing="-1" fill="${C.ink}">${esc(clip(name, 14))}</text>
<text x="${X + P}" y="${Y + 178}" font-size="64" font-weight="800" letter-spacing="-2" fill="${C.ink}">${tot.toLocaleString("en-US")}</text>
<text x="${X + P}" y="${Y + 210}" font-size="20" font-weight="600" fill="${C.mute}">total downloads</text>
<clipPath id="hbar"><rect x="${X + P}" y="${Y + 236}" width="${BW}" height="12" rx="6"/></clipPath>
<g clip-path="url(#hbar)"><rect x="${X + P}" y="${Y + 236}" width="${wm}" height="12" fill="${C.mr}"/><rect x="${X + P + wm + 3}" y="${Y + 236}" width="${BW - wm - 3}" height="12" fill="${C.cf}"/></g>
${row(LOGOS.mr, C.mr, "Modrinth", mr, Y + 296)}
${row(LOGOS.cf, C.cf, "CurseForge", cf, Y + 338)}`;

  const foot = `<text x="${L}" y="596" font-size="20" font-weight="700" fill="${C.ink}" opacity=".85">CreatorStats</text>
<text x="${L + 132}" y="596" font-size="20" fill="#6c6875">${esc(siteHost ? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(siteHost) ? "http://" : "https://") + siteHost : "")}</text>`;
  return raster(svgDoc(BG_DEFS, BG + shapesSvg(shapes) + left + card + foot));
}
