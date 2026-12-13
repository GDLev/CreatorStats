// The owner's stats page (/admin) is behind HTTP Basic auth. .env holds ADMIN_USER and ADMIN_PASSWORD_HASH
// ("scrypt:<salt hex>:<hash hex>", made by scripts/admin-login.sh), never the password itself.
// Without both, the page doesn't exist (404).
import { scryptSync, timingSafeEqual } from "node:crypto";
import { shared } from "./store";

const conf = () => {
  const user = process.env.ADMIN_USER, [kind, salt, hash] = (process.env.ADMIN_PASSWORD_HASH || "").split(":");
  return user && kind === "scrypt" && salt && hash ? { user, salt: Buffer.from(salt, "hex"), hash: Buffer.from(hash, "hex") } : null;
};

export const adminEnabled = () => conf() !== null;

// scrypt is slow on purpose, so a header that already passed is remembered (a few, for this process only).
const passed = shared("admin-auth", () => new Set<string>());

const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export function adminAllowed(authorization: string | null): boolean {
  const c = conf();
  if (!c || !authorization?.startsWith("Basic ")) return false;
  if (passed.has(authorization)) return true;
  const decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8"), i = decoded.indexOf(":");
  if (i < 0) return false;
  const userOk = same(Buffer.from(decoded.slice(0, i)), Buffer.from(c.user));
  const passOk = same(scryptSync(decoded.slice(i + 1), c.salt, c.hash.length), c.hash);
  if (!userOk || !passOk) return false;
  if (passed.size >= 8) passed.clear();
  passed.add(authorization);
  return true;
}
