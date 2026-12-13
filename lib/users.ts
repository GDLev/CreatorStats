// data/users.json: every creator name looked up, with counts and timestamps (analytics only). Usernames only,
// no IPs or visitor data. Kept in memory, written atomically (tmp file + rename) at most every 2 s.
import fs from "node:fs";
import path from "node:path";
import { shared } from "./store";
import type { Stats } from "./platforms";

export type Entry = {
  name: string; checks: number; embeds: number; first: string; last?: string; cf?: string;
  modrinth?: boolean; curseforge?: boolean; downloads?: number; stars?: number | null;
  people?: number; // different people who opened this profile, each counted once a day (lib/visitors.ts)
};

const FILE = process.env.USERS_FILE || path.join(/* turbopackIgnore: true */ process.cwd(), "data", "users.json");

const state = shared("users", () => {
  const users = new Map<string, Entry>(); // lowercased name -> entry
  try { for (const u of JSON.parse(fs.readFileSync(FILE, "utf8"))) users.set(u.name.toLowerCase(), u); }
  catch (e) { if (e.code !== "ENOENT") console.error("users.json unreadable, starting a new one:", e.message); }
  return { users, timer: null as NodeJS.Timeout | null };
});

function save() {
  if (state.timer) return;
  state.timer = setTimeout(async () => {
    state.timer = null;
    const list = [...state.users.values()].sort((a, b) => b.checks - a.checks || (b.last || "").localeCompare(a.last || ""));
    try {
      await fs.promises.mkdir(path.dirname(FILE), { recursive: true });
      await fs.promises.writeFile(FILE + ".tmp", JSON.stringify(list, null, 2));
      await fs.promises.rename(FILE + ".tmp", FILE);
    } catch (e) { console.error("users.json write failed:", e.message); }
  }, 2000);
}

// kind: "page" (stats page or API lookup) or "embed" (embed image fetched, e.g. by Discord)
export function recordUser(name: string, cf: string, s: Stats, kind: "page" | "embed") {
  const key = name.toLowerCase(), now = new Date().toISOString();
  const u = state.users.get(key) || { name, checks: 0, embeds: 0, first: now };
  if (kind === "embed") u.embeds++; else u.checks++;
  Object.assign(u, {
    name, last: now, cf: cf.toLowerCase() !== key ? cf : undefined,
    modrinth: !!s.mr?.found, curseforge: !!s.cf?.found, downloads: s.total, stars: s.stars,
  });
  state.users.set(key, u);
  save();
}

// One more person opened this creator's page today (lib/visitors.ts decides who is new).
export function addPerson(name: string) {
  const u = state.users.get(name.toLowerCase());
  if (!u) return;
  u.people = (u.people || 0) + 1;
  save();
}

// Everyone looked up so far, for the sitemap and the owner's stats page.
export const allUsers = (): readonly Entry[] => [...state.users.values()];
