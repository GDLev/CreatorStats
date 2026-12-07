// MCP server: JSON-RPC over Streamable HTTP, stateless, plain JSON responses (no session, no event stream).
import { creator, project } from "./api";

export const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

export const TOOLS = [
  {
    name: "get_creator_stats",
    title: "Creator stats",
    description: "Total downloads and stars for a Minecraft content creator on Modrinth and CurseForge, with their top projects on each. Results are cached for up to an hour.",
    inputSchema: {
      type: "object",
      properties: {
        username: { type: "string", description: "Username on Modrinth (also used for CurseForge unless curseforge_username is given)." },
        curseforge_username: { type: "string", description: "CurseForge username, when it differs from the Modrinth one." },
      },
      required: ["username"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true, idempotentHint: true },
  },
  {
    name: "get_project_stats",
    title: "Project stats",
    description: "Downloads and stars for one project (mod, modpack, resource pack…) on Modrinth and CurseForge, with downloads for its latest versions. The same project on the other platform is found by name unless twin_id is given. Results are cached for up to an hour.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["modrinth", "curseforge"], description: "Platform the id belongs to." },
        id: { type: "string", description: "Modrinth slug or id, or numeric CurseForge project id." },
        twin_id: { type: "string", description: "Id of the same project on the other platform, or \"none\" to skip it." },
      },
      required: ["platform", "id"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true, idempotentHint: true },
  },
];

export const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function callTool(name: string, args: Record<string, unknown> = {}) {
  let r;
  if (name === "get_creator_stats") r = await creator(args.username, args.curseforge_username);
  else if (name === "get_project_stats") r = await project(args.platform, args.id, args.twin_id);
  else return null;
  const ok = r.status === 200;
  return {
    content: [{ type: "text", text: ok ? JSON.stringify(r.body, null, 2) : r.body.error }],
    ...(ok ? { structuredContent: r.body } : {}),
    isError: !ok,
  };
}

// One JSON-RPC message -> its answer, or null for a notification.
export async function rpc(msg: any) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return rpcError(msg?.id, -32600, "Invalid request");
  if (msg.id === undefined) return null; // notifications/initialized, notifications/cancelled, ...
  const { id, method, params = {} } = msg;
  switch (method) {
    case "initialize":
      return { jsonrpc: "2.0", id, result: {
        protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "creatorstats", title: "CreatorStats", version: "2.0.0" },
        instructions: "Look up Modrinth and CurseForge download and star counts for Minecraft creators and their projects. Use get_creator_stats for a person, get_project_stats for a single project.",
      } };
    case "ping": return { jsonrpc: "2.0", id, result: {} };
    case "tools/list": return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    case "tools/call": {
      const out = await callTool(params.name, params.arguments || {}).catch(e => ({ content: [{ type: "text", text: `Lookup failed: ${e.message}` }], isError: true }));
      return out ? { jsonrpc: "2.0", id, result: out } : rpcError(id, -32602, `Unknown tool: ${params.name}`);
    }
    default: return rpcError(id, -32601, `Method not found: ${method}`);
  }
}
