// Reading a page's URL: path segments, query values, and the address the proxy passes to not-found pages.
import { headers } from "next/headers";

export type SearchParams = Record<string, string | string[] | undefined>;

export function segment(s: string) {
  try { return decodeURIComponent(s); } catch { return s; }
}

export const query = (sp: SearchParams, key: string) => {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v) ?? null;
};

// The query string as it was typed: "?animated" stays "?animated", not "?animated=".
export function queryString(sp: SearchParams) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) for (const x of Array.isArray(v) ? v : [v ?? ""]) q.append(k, x);
  const s = q.toString().replace(/=(&|$)/g, "$1");
  return s ? "?" + s : "";
}

// not-found pages get no params; proxy.ts passes the requested address in a header instead.
export async function requestedUrl() {
  return new URL((await headers()).get("x-cs-url") || "/", "http://x");
}
