// /docs/mcp: the MCP server.
import type { Metadata, Viewport } from "next";
import CodeBlock from "@/components/CodeBlock";
import DocsHeader, { cacheText } from "@/components/DocsHeader";
import NavLink from "@/components/NavLink";
import { API_TTL } from "@/lib/api";
import { EXAMPLE_USER } from "@/lib/example";
import { PROTOCOLS } from "@/lib/mcp";
import { RATE } from "@/lib/rate-limit";
import { origin } from "@/lib/site";
import { visit } from "@/lib/visitors";

export const metadata: Metadata = {
  title: "MCP server for Modrinth & CurseForge stats · CreatorStats",
  description: "Connect Claude, ChatGPT, Cursor or any MCP client to CreatorStats and ask about any creator's or project's Modrinth and CurseForge downloads.",
  openGraph: { siteName: "CreatorStats", title: "CreatorStats MCP server", description: "Connect Claude, ChatGPT, Cursor or any MCP client to CreatorStats and ask about any creator's or project's Modrinth and CurseForge downloads." },
  twitter: { title: "CreatorStats MCP server", description: "Connect Claude, ChatGPT, Cursor or any MCP client to CreatorStats and ask about any creator's or project's Modrinth and CurseForge downloads." },
};
export const viewport: Viewport = { themeColor: "#1bd96a" };

const list = (xs: string[]) => xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];

export default async function McpDocs() {
  await visit();
  const url = `${await origin()}/mcp`;
  return (
    <>
      <DocsHeader active="mcp" />
      <article className="doc">
        <p className="lead">Add CreatorStats to Claude or any other MCP client, then ask about downloads in plain words. It needs no key and only reads public stats.</p>
        <CodeBlock code={url} />

        <h2>Connect</h2>
        <p><b>Claude Code</b>: run this once.</p>
        <CodeBlock code={`claude mcp add --transport http creatorstats ${url}`} />
        <p><b>Claude (desktop or web)</b>: open Settings, then Connectors, choose Add custom connector, and paste the address above.</p>
        <p><b>Other clients</b> (Cursor, VS Code, Windsurf…) take a JSON entry like this:</p>
        <CodeBlock code={JSON.stringify({ mcpServers: { creatorstats: { type: "http", url } } }, null, 2)} />

        <h2>Tools</h2>
        <h3>get_creator_stats</h3>
        <p>Downloads and stars for a creator on Modrinth and CurseForge, with their top projects.</p>
        <table className="params">
          <thead><tr><th>Argument</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>username</code></td><td>Modrinth username, also used for CurseForge.</td></tr>
            <tr><td><code>curseforge_username</code></td><td>Optional. CurseForge username, when it differs.</td></tr>
          </tbody>
        </table>
        <h3>get_project_stats</h3>
        <p>Downloads and stars for one project, with downloads for its latest versions.</p>
        <table className="params">
          <thead><tr><th>Argument</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>platform</code></td><td><code>modrinth</code> or <code>curseforge</code>.</td></tr>
            <tr><td><code>id</code></td><td>Modrinth slug or id, or the numeric CurseForge project id.</td></tr>
            <tr><td><code>twin_id</code></td><td>Optional. Id on the other platform, or <code>none</code>.</td></tr>
          </tbody>
        </table>
        <p>Both tools return the same data as the <NavLink href="/docs/api">JSON API</NavLink>.</p>

        <h2>Things to ask</h2>
        <ul>
          <li>How many downloads does {EXAMPLE_USER} have across Modrinth and CurseForge?</li>
          <li>Which of {EXAMPLE_USER}&apos;s projects is the most popular?</li>
          <li>How many downloads did the last five Better MC Screenshots versions get?</li>
        </ul>

        <h2>Caching</h2>
        <p>The MCP server and the JSON API share one cache. {cacheText(API_TTL / 3600000)}</p>

        <h2>Rate limits</h2>
        <p>Each client can send {RATE.mcp} messages a minute; a batch counts each message in it. Over the limit, the server answers <code>429 Too Many Requests</code> with a <code>Retry-After</code> header and a JSON-RPC error saying how long to wait. The MCP server and the JSON API have separate limits.</p>

        <h2>Details</h2>
        <p>Streamable HTTP transport, stateless: every request is a JSON-RPC <code>POST</code> answered with plain JSON, with no session and no event stream. Supported protocol versions: {list(PROTOCOLS)}.</p>
        <CodeBlock code={`curl -s ${url} \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_creator_stats","arguments":{"username":"${EXAMPLE_USER}"}}}'`} />
      </article>
    </>
  );
}
