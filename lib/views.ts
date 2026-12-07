// Search counter: each search sent through /u adds one. Stored in data/views.txt, written every 5 minutes.
import fs from "node:fs";
import path from "node:path";
import { shared } from "./store";

const FILE = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "views.txt");

const state = shared("views", () => {
  let count = 0;
  try { count = Number(fs.readFileSync(FILE, "utf8")) || 0; } catch {}
  const write = () => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, String(state.count)); } catch {} };
  setInterval(write, 5 * 60 * 1000).unref();
  return { count };
});

export const addView = () => { state.count++; };
export const views = () => state.count;
