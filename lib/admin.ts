// The owner's stats page (/admin) is behind HTTP Basic auth. The password is ADMIN_TOKEN in .env; any user name
// works. Without ADMIN_TOKEN the page doesn't exist (404).
import { timingSafeEqual } from "node:crypto";

export const adminEnabled = () => !!process.env.ADMIN_TOKEN;

export function adminAllowed(authorization: string | null): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token || !authorization?.startsWith("Basic ")) return false;
  const decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8");
  const given = Buffer.from(decoded.slice(decoded.indexOf(":") + 1)), want = Buffer.from(token);
  return given.length === want.length && timingSafeEqual(given, want);
}
