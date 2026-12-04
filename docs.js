// Home-page developer panel and the /docs/api, /docs/mcp pages.
import { API_TTL } from "./api.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const HOURS = API_TTL / 3600000;
export const EXAMPLE_USER = "GDLev";

export const DOCS_CSS = `
:root{--mono:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;--code:color-mix(in srgb,var(--ink) 5%,var(--card))}
code,pre{font-family:var(--mono);font-size:12.5px}
/* Home: two ways in for developers, one panel split down the middle */
.dev{margin-top:28px;display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:12px;
  background:color-mix(in srgb,var(--card) 82%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);overflow:hidden}
.dev a{display:flex;flex-direction:column;gap:4px;padding:16px 18px 18px;text-decoration:none;min-width:0;transition:background-color .15s}
.dev a+a{border-left:1px solid var(--line)}
.dev a:hover{background:color-mix(in srgb,var(--ink) 3%,transparent)}
.dev a:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
.dev b{font-size:15px;letter-spacing:-.01em}
.dev span{font-size:13px;color:var(--mute)}
.dev code{margin-top:8px;display:block;padding:7px 10px;border-radius:7px;background:var(--code);color:var(--ink);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dev code i{font-style:normal;color:var(--mr-ink);transition:color .15s}
.dev code i.typed{color:var(--ink);text-decoration:underline;text-decoration-color:var(--mr);text-underline-offset:3px;text-decoration-thickness:2px}
.dev .go{margin-top:auto;padding-top:10px;font-size:13px;font-weight:600;color:var(--ink)}
.dev a:hover .go{text-decoration:underline}
@media (max-width:560px){.dev{grid-template-columns:1fr}.dev a+a{border-left:0;border-top:1px solid var(--line)}}
/* Docs */
.dtabs{display:flex;gap:4px;margin:4px 0 8px;padding:4px;width:max-content;border:1px solid var(--line);border-radius:10px;background:var(--card)}
.dtabs a{padding:6px 14px;border-radius:7px;font-size:14px;font-weight:600;color:var(--mute);text-decoration:none}
.dtabs a:hover{color:var(--ink)}.dtabs a[aria-current]{background:var(--ink);color:var(--bg)}
.dtabs a:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.doc{max-width:68ch}
.doc h2{font-size:20px;letter-spacing:-.015em;margin:36px 0 8px}
.doc h3{font-size:15px;margin:24px 0 6px;font-family:var(--mono);font-weight:600;overflow-wrap:anywhere}
.doc p,.doc li{color:color-mix(in srgb,var(--ink) 82%,var(--mute))}
.doc p{margin:0 0 12px}.doc ul{margin:0 0 12px;padding-left:20px}.doc li{display:list-item;border:0;padding:2px 0}
.doc :not(pre)>code{padding:1px 5px;border-radius:5px;background:var(--code)}
.lead{font-size:17px;line-height:1.55;margin:18px 0 8px!important;color:var(--ink)!important}
.pre{position:relative;margin:0 0 14px}
.pre pre{margin:0;padding:12px 14px;border:1px solid var(--line);border-radius:9px;background:var(--code);overflow-x:auto;line-height:1.55;tab-size:2}
.pre button{position:absolute;top:6px;right:6px;padding:4px 9px;font-size:12px;font-weight:600;border-radius:6px;background:var(--card);color:var(--mute);border:1px solid var(--line);opacity:0;transition:opacity .15s}
.pre:hover button,.pre button:focus-visible,.pre button.done{opacity:1}
@media (hover:none){.pre button{opacity:1}}
.params{width:100%;border-collapse:collapse;margin:0 0 14px;font-size:14px}
.params th,.params td{text-align:left;vertical-align:top;padding:8px 10px 8px 0;border-bottom:1px solid var(--line)}
.params th{font-size:12px;color:var(--mute);font-weight:600}
.params td:first-child{white-space:nowrap}.params td:first-child code{font-weight:600}
.method{display:inline-block;margin-right:6px;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:700;background:color-mix(in srgb,var(--mr) 18%,transparent);color:var(--mr-ink)}
`;

// Copy buttons on code blocks. Runs again after each in-page navigation.
const COPY_JS = `<script>document.querySelectorAll(".pre button").forEach(b=>b.onclick=async()=>{const t=b.previousElementSibling.innerText;
try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement("textarea");a.value=t;document.body.append(a);a.select();document.execCommand("copy");a.remove()}
b.textContent="Copied";b.classList.add("done");clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent="Copy";b.classList.remove("done")},1500)})</script>`;
const pre = text => `<div class="pre"><pre><code>${esc(text)}</code></pre><button type="button">Copy</button></div>`;

// Under the search form on the home page. The API path follows what is typed into the search field.
export function devPanel(origin) {
  return `<nav class="dev" aria-label="Developer tools">
<a href="/docs/api"><b>JSON API</b><span>Fetch any creator's downloads, stars and top projects in one request.</span>
<code>GET /api/v1/creator/<i data-live>${esc(EXAMPLE_USER)}</i></code><span class="go">API docs</span></a>
<a href="/docs/mcp"><b>MCP server</b><span>Let Claude or another assistant look up the same stats while you chat.</span>
<code>${esc(origin)}/mcp</code><span class="go">MCP docs</span></a>
</nav>
<script>(()=>{const i=document.querySelector('form input[name="name"]'),o=document.querySelector(".dev [data-live]");if(!i||!o)return;
const u=()=>{const v=i.value.trim();o.textContent=v?encodeURIComponent(v):${JSON.stringify(EXAMPLE_USER)};o.classList.toggle("typed",!!v)};i.addEventListener("input",u);u()})()</script>`;
}

const head = (active) => `<h1><a href="/" style="text-decoration:none">CreatorStats</a></h1><p class="sub">Developer docs</p>
<nav class="dtabs" aria-label="Docs">
<a href="/docs/api"${active === "api" ? ' aria-current="page"' : ""}>JSON API</a>
<a href="/docs/mcp"${active === "mcp" ? ' aria-current="page"' : ""}>MCP server</a></nav>`;

const cacheText = `Answers are kept in memory for ${HOURS === 1 ? "an hour" : `${HOURS} hours`}, so asking again within that time is instant and does not hit Modrinth or CurseForge. If one of them could not be reached, the answer is kept for a minute only.`;

export function apiDocs(origin) {
  const base = `${origin}/api/v1`;
  return `${head("api")}<article class="doc">
<p class="lead">Read-only JSON. No key, no sign-up, and any website can call it from the browser.</p>
${pre(`curl ${base}/creator/${EXAMPLE_USER}`)}

<h2>Creator</h2>
<h3><span class="method">GET</span>/api/v1/creator/{username}</h3>
<p>Downloads and stars on both platforms, plus the top 5 projects on each, sorted by downloads.</p>
<table class="params"><thead><tr><th>Parameter</th><th>Description</th></tr></thead><tbody>
<tr><td><code>username</code></td><td>Modrinth username. Also used for CurseForge unless <code>cf</code> is set.</td></tr>
<tr><td><code>cf</code></td><td>Optional. CurseForge username, when it differs.</td></tr>
</tbody></table>
${pre(`{
  "username": "${EXAMPLE_USER}",
  "curseforge_username": "${EXAMPLE_USER}",
  "total_downloads": 117144,
  "total_stars": 117,
  "modrinth": {
    "found": true,
    "username": "${EXAMPLE_USER}",
    "profile_url": "https://modrinth.com/user/${EXAMPLE_USER}",
    "downloads": 48768,
    "stars": 86,
    "star_label": "followers",
    "project_count": 4,
    "top_projects": [
      {
        "name": "Better MC Screenshots",
        "id": "better-mc-screenshots",
        "url": "https://modrinth.com/mod/better-mc-screenshots",
        "downloads": 42813,
        "stars": 61
      },
      …
    ]
  },
  "curseforge": { "found": true, "downloads": 68376, "stars": 31, "project_count": 2, … },
  "page_url": "/u/${EXAMPLE_USER}",
  "cache": {
    "cached_at": "2026-12-04T12:00:00.000Z",
    "expires_at": "2026-12-04T13:00:00.000Z",
    "hit": false
  }
}`)}

<h2>Project</h2>
<h3><span class="method">GET</span>/api/v1/project/{platform}/{id}</h3>
<p>One project on both platforms, with downloads for its 5 latest versions on each. The same project on the other platform is found by name, from the author's projects there.</p>
<table class="params"><thead><tr><th>Parameter</th><th>Description</th></tr></thead><tbody>
<tr><td><code>platform</code></td><td><code>modrinth</code> or <code>curseforge</code>.</td></tr>
<tr><td><code>id</code></td><td>Modrinth slug or id, or the numeric CurseForge project id.</td></tr>
<tr><td><code>twin</code></td><td>Optional. Id of the same project on the other platform, or <code>none</code> to leave it out.</td></tr>
</tbody></table>
${pre(`curl ${base}/project/modrinth/sodium`)}
<p>Each version in <code>latest_versions</code> has <code>name</code>, <code>downloads</code>, <code>date</code>, <code>minecraft</code>, <code>loaders</code>, <code>type</code> and <code>url</code>.</p>

<h2>Caching</h2>
<p>${cacheText}</p>
<p>Every answer says when it was stored in <code>cache.cached_at</code> and when it will be looked up again in <code>cache.expires_at</code>. The same information is in the <code>X-Cache</code> (<code>HIT</code> or <code>MISS</code>), <code>Age</code> and <code>Cache-Control</code> headers.</p>

<h2>Errors</h2>
<p>Errors come back as <code>{ "error": "…" }</code> with a status code:</p>
<ul><li><code>400</code> a parameter is missing or wrong.</li>
<li><code>404</code> no such creator or project.</li>
<li><code>502</code> Modrinth or CurseForge could not be reached. Try again in a minute.</li></ul>
<p>The older <code>/api/{username}</code> address still works and returns the raw format the site uses internally. New code should use <code>/api/v1</code>.</p>
</article>${COPY_JS}`;
}

export function mcpDocs(origin) {
  const url = `${origin}/mcp`;
  return `${head("mcp")}<article class="doc">
<p class="lead">Add CreatorStats to Claude or any other MCP client, then ask about downloads in plain words. It needs no key and only reads public stats.</p>
${pre(url)}

<h2>Connect</h2>
<p><b>Claude Code</b>: run this once.</p>
${pre(`claude mcp add --transport http creatorstats ${url}`)}
<p><b>Claude (desktop or web)</b>: open Settings, then Connectors, choose Add custom connector, and paste the address above.</p>
<p><b>Other clients</b> (Cursor, VS Code, Windsurf…) take a JSON entry like this:</p>
${pre(`{
  "mcpServers": {
    "creatorstats": {
      "type": "http",
      "url": "${url}"
    }
  }
}`)}

<h2>Tools</h2>
<h3>get_creator_stats</h3>
<p>Downloads and stars for a creator on Modrinth and CurseForge, with their top projects.</p>
<table class="params"><thead><tr><th>Argument</th><th>Description</th></tr></thead><tbody>
<tr><td><code>username</code></td><td>Modrinth username, also used for CurseForge.</td></tr>
<tr><td><code>curseforge_username</code></td><td>Optional. CurseForge username, when it differs.</td></tr>
</tbody></table>
<h3>get_project_stats</h3>
<p>Downloads and stars for one project, with downloads for its latest versions.</p>
<table class="params"><thead><tr><th>Argument</th><th>Description</th></tr></thead><tbody>
<tr><td><code>platform</code></td><td><code>modrinth</code> or <code>curseforge</code>.</td></tr>
<tr><td><code>id</code></td><td>Modrinth slug or id, or the numeric CurseForge project id.</td></tr>
<tr><td><code>twin_id</code></td><td>Optional. Id on the other platform, or <code>none</code>.</td></tr>
</tbody></table>
<p>Both tools return the same data as the <a href="/docs/api">JSON API</a>.</p>

<h2>Things to ask</h2>
<ul><li>How many downloads does ${EXAMPLE_USER} have across Modrinth and CurseForge?</li>
<li>Which of ${EXAMPLE_USER}'s projects is the most popular?</li>
<li>How did the last five Sodium releases do on Modrinth?</li></ul>

<h2>Caching</h2>
<p>The MCP server and the JSON API share one cache. ${cacheText}</p>

<h2>Details</h2>
<p>Streamable HTTP transport, stateless: every request is a JSON-RPC <code>POST</code> answered with plain JSON, with no session and no event stream. Supported protocol versions: 2025-11-25, 2025-06-18, 2025-03-26 and 2024-11-05.</p>
${pre(`curl -s ${url} \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_creator_stats","arguments":{"username":"${EXAMPLE_USER}"}}}'`)}
</article>${COPY_JS}`;
}
