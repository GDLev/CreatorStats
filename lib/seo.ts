// Page descriptions for search engines and link previews, built from the live numbers.
import { fmt } from "./format";
import type { Pair, Stats } from "./platforms";

const where = (mr: boolean, cf: boolean) => (mr && cf ? "Modrinth and CurseForge" : mr ? "Modrinth" : "CurseForge");
// For titles: "Modrinth & CurseForge", or the one platform.
export const platformsShort = (mr: boolean, cf: boolean) => (mr && cf ? "Modrinth & CurseForge" : mr ? "Modrinth" : "CurseForge");
const count = (n: number, word: string) => `${fmt(n)} ${word}${n === 1 ? "" : "s"}`;

export function creatorDescription(shown: string, s: Stats) {
  const projects = (s.mr.found ? s.mr.count : 0) + (s.cf.found ? s.cf.count : 0);
  const top = [...(s.mr.found ? s.mr.top : []), ...(s.cf.found ? s.cf.top : [])].sort((a, b) => b.downloads - a.downloads)[0];
  const stars = s.stars ? ` and ${count(s.stars, "star")}` : "";
  return `${shown} has ${count(s.total, "download")}${stars} across ${count(projects, "project")} on ${where(s.mr.found, s.cf.found)}.`
    + (top ? ` Most downloaded: ${top.name}.` : "")
    + " Live stats, top projects and a README badge.";
}

export function projectDescription(pair: Pair, name: string) {
  const found = [pair.mr, pair.cf].filter(x => x.found);
  const total = found.reduce((n, x) => n + ((x.found && x.downloads) || 0), 0);
  const author = found.map(x => (x.found ? x.author : null)).find(Boolean);
  return `${name}${author ? ` by ${author}` : ""}: ${count(total, "download")} on ${where(pair.mr.found, pair.cf.found)}.`
    + " Downloads for each recent version, updated every hour.";
}

export function compareDescription(na: string, sa: Stats, nb: string, sb: Stats) {
  const t = (s: Stats) => (s.mr.found || s.cf.found ? fmt(s.total) : "no");
  return `${na} vs ${nb}: ${t(sa)} vs ${t(sb)} downloads on Modrinth and CurseForge, with stars, projects and each one's most downloaded mod.`;
}

export const HOME = {
  title: "CreatorStats: Modrinth & CurseForge download stats for any creator",
  description: "Look up any Minecraft creator's total downloads, stars and top projects on Modrinth and CurseForge. Free JSON API, README badges and an MCP server for AI assistants.",
};
