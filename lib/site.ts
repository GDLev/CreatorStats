// The address the visitor used, for links shown on the page (API and MCP URLs, embed images).
import { headers } from "next/headers";

export async function origin() {
  const h = await headers();
  const proto = (h.get("x-forwarded-proto") || "http").split(",")[0].trim();
  return `${proto}://${h.get("x-forwarded-host") || h.get("host")}`;
}
