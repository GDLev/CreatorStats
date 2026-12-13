// Unique people, counted without keeping who they are. A visitor is a hash of their address and browser with a
// random salt that changes every day, so the same person can't be followed from one day to the next. Saved in
// data/visitors.json: per day only the totals; for today also the salt and the hashes (so a restart doesn't count
// everyone twice), which are dropped when the day ends. Bots, link previews and Next.js prefetches don't count.
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { headers } from "next/headers";
import { clientIp } from "./rate-limit";
import { shared } from "./store";
import { addPerson } from "./users";

export type Day = { people: number; views: number };
type Saved = { day: string; salt: string; seen: string[]; pairs: string[]; days: Record<string, Day> };

const FILE = process.env.VISITORS_FILE || path.join(/* turbopackIgnore: true */ process.cwd(), "data", "visitors.json");
const KEEP_DAYS = 400;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|curl|wget|python|httpx|go-http|java\/|node-fetch|axios|okhttp|headless|lighthouse|monitor|uptime/i;

// Today's date where the site is run from.
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

const state = shared("visitors", () => {
  let saved: Saved | null = null;
  try { saved = JSON.parse(fs.readFileSync(FILE, "utf8")); }
  catch (e) { if (e.code !== "ENOENT") console.error("visitors.json unreadable, starting a new one:", e.message); }
  const fresh = saved?.day === today();
  return {
    day: fresh ? saved!.day : today(),
    salt: fresh ? saved!.salt : randomBytes(16).toString("hex"),
    seen: new Set(fresh ? saved!.seen : []),
    pairs: new Set(fresh ? saved!.pairs : []),
    days: saved?.days || {},
    timer: null as NodeJS.Timeout | null,
  };
});

function rollOver() {
  const d = today();
  if (state.day === d) return;
  Object.assign(state, { day: d, salt: randomBytes(16).toString("hex"), seen: new Set(), pairs: new Set() });
  const keys = Object.keys(state.days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete state.days[k];
}

function save() {
  if (state.timer) return;
  state.timer = setTimeout(async () => {
    state.timer = null;
    const out: Saved = { day: state.day, salt: state.salt, seen: [...state.seen], pairs: [...state.pairs], days: state.days };
    try {
      await fs.promises.mkdir(path.dirname(FILE), { recursive: true });
      await fs.promises.writeFile(FILE + ".tmp", JSON.stringify(out));
      await fs.promises.rename(FILE + ".tmp", FILE);
    } catch (e) { console.error("visitors.json write failed:", e.message); }
  }, 2000);
}

// One page shown to a person. `profiles`: the creators on that page; each counts its own people too.
export function recordVisit(headers: Headers, profiles: string[] = []) {
  const ua = headers.get("user-agent") || "";
  if (!ua || BOT.test(ua) || headers.get("next-router-prefetch") || headers.get("purpose") === "prefetch") return;
  rollOver();
  const id = createHash("sha256").update(`${state.salt}|${clientIp(headers)}|${ua}`).digest("hex").slice(0, 16);
  const d = (state.days[state.day] ??= { people: 0, views: 0 });
  d.views++;
  if (!state.seen.has(id)) { state.seen.add(id); d.people++; }
  for (const p of profiles) {
    const key = `${p.toLowerCase()}|${id}`;
    if (!state.pairs.has(key)) { state.pairs.add(key); addPerson(p); }
  }
  save();
}

// Daily totals, newest first.
export function visitorDays(): [string, Day][] {
  rollOver();
  return Object.entries(state.days).sort((a, b) => b[0].localeCompare(a[0]));
}

// For pages: counts the request being rendered.
export async function visit(profiles: string[] = []) { recordVisit(await headers(), profiles); }
