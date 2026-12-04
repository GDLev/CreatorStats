// Home-page developer panel and the /docs/api, /docs/mcp pages.
import { API_TTL } from "./api.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const HOURS = API_TTL / 3600000;
export const EXAMPLE_USER = "GDLev";

export const DOCS_CSS = `
:root{--mono:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;--code:color-mix(in srgb,var(--ink) 5%,var(--card))}
code,pre{font-family:var(--mono);font-size:12.5px}
.wrap.home{max-width:1060px;padding-top:clamp(40px,7vh,80px)}
/* Home: two tiles under the search, each a live preview of what you get */
.tiles{margin-top:32px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
.tile{display:flex;flex-direction:column;gap:14px;min-width:0;padding:20px;border:1px solid var(--line);border-radius:14px;
  background:color-mix(in srgb,var(--card) 88%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.tile header{display:flex;gap:12px;align-items:flex-start}
.ico{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:var(--code);color:var(--ink)}
.ico svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.tile h2{margin:0;font-size:17px;line-height:1.3;letter-spacing:-.015em}
.tile header p{margin:2px 0 0;font-size:13.5px;line-height:1.45;color:var(--mute)}
.win,.chat{flex:1;min-height:220px;border:1px solid var(--line);border-radius:10px;background:var(--code);transition:opacity .2s}
.tiles.busy .win,.tiles.busy .chat{opacity:.5}
.win{display:flex;flex-direction:column;overflow:hidden}
.bar{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid var(--line);font:12px/1.4 var(--mono);color:var(--mute);white-space:nowrap}
.bar .path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--ink)}
.st{flex:none;padding:1px 7px;border-radius:5px;font-weight:700;font-size:11px}
.st.ok{background:color-mix(in srgb,var(--mr) 18%,transparent);color:var(--mr-ink)}
.st.bad{background:color-mix(in srgb,var(--cf) 18%,transparent);color:var(--cf-ink)}
.win pre{flex:1;margin:0;padding:12px 14px;font-size:12.5px;line-height:1.65;overflow-x:auto;white-space:pre}
.win .k{color:var(--mute)}.win .s{color:var(--mr-ink)}.win .v{color:var(--ink);font-weight:700}.win .z{color:var(--cf-ink)}
.chat{display:flex;flex-direction:column;gap:12px;padding:16px}
.chat p{margin:0;font-size:14px;line-height:1.5}
.chat .q{align-self:flex-end;max-width:88%;padding:8px 13px;border-radius:14px 14px 4px 14px;background:var(--ink);color:var(--bg)}
.chat .tool{align-self:flex-start;max-width:100%;padding:4px 9px;border:1px dashed color-mix(in srgb,var(--mute) 45%,transparent);border-radius:7px;
  font:12px/1.5 var(--mono);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chat .tool b{color:var(--ink);font-weight:600}
.chat .a{max-width:94%}
.chat .top{margin:8px 0 0;padding:0;border-top:1px solid var(--line)}
.chat .top li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line);font-size:13.5px}
.chat .top li span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chat .top li b{font-variant-numeric:tabular-nums;font-weight:600}
.tile .pre{margin:0}
.tile .pre pre{padding:9px 72px 9px 12px;white-space:pre;overflow-x:auto;scrollbar-width:none;
  -webkit-mask-image:linear-gradient(to right,#000 calc(100% - 96px),transparent calc(100% - 66px));mask-image:linear-gradient(to right,#000 calc(100% - 96px),transparent calc(100% - 66px))}
.tile .pre pre::-webkit-scrollbar{display:none}
.tile .pre button{top:50%;transform:translateY(-50%);opacity:1}
.doclink{align-self:flex-start;font-size:14px;font-weight:600;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:4px;text-decoration-thickness:2px;transition:text-decoration-color .15s}
.doclink:hover{text-decoration-color:currentColor}
.doclink:focus-visible{outline:2px solid var(--focus);outline-offset:3px;border-radius:3px}
@media (max-width:720px){.tiles{grid-template-columns:1fr}.win,.chat{min-height:0}}
@media (max-width:480px){.tile{padding:16px}.win pre{font-size:11.5px;padding:10px 12px}}
/* Docs */
.dtabs{display:flex;gap:4px;margin:4px 0 8px;padding:4px;width:max-content;border:1px solid var(--line);border-radius:10px;background:var(--card)}
.dtabs a{padding:6px 14px;border-radius:7px;font-size:14px;font-weight:600;color:var(--mute);text-decoration:none}
.dtabs a:hover{color:var(--ink)}.dtabs a[aria-current]{background:var(--ink);color:var(--bg)}
.dtabs a:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
/* The whole docs column (title, tabs, text) is one reading width, centred, so both margins match. */
.wrap.docs{max-width:700px}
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

// Renders the two previews. Self-contained: the same source runs on the server (first paint) and in the
// browser (after typing), via Function.prototype.toString.
function previewRender() {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = v => Number(v || 0).toLocaleString("en-US");
  const k = s => `<span class="k">"${s}"</span>`;
  const str = s => `<span class="s">"${esc(s)}"</span>`;
  const val = v => v == null || typeof v === "boolean" ? `<span class="z">${v}</span>` : `<span class="v">${v}</span>`;
  // One platform is opened up to show a project; the other stays on one line.
  const side = (p, open) => {
    if (!p || !p.found) return `{ ${k("found")}: ${val(false)} }`;
    const t = (p.top_projects || [])[0];
    if (!open || !t) return `{ ${k("downloads")}: ${val(p.downloads)}, … }`;
    return `{\n    ${k("downloads")}: ${val(p.downloads)},\n    ${k("top_projects")}: [{ ${k("name")}: ${str(t.name)}, … }, …]\n  }`;
  };
  function json(d) {
    const b = d.body || {};
    if (d.status !== 200) return `{\n  ${k("error")}: ${str(b.error)}\n}`;
    return `{\n  ${k("username")}: ${str(b.username)},\n  ${k("total_downloads")}: ${val(b.total_downloads)},\n  ${k("total_stars")}: ${val(b.total_stars)},\n  ${k("modrinth")}: ${side(b.modrinth, true)},\n  ${k("curseforge")}: ${side(b.curseforge, !b.modrinth?.found)},\n  ${k("cache")}: { ${k("hit")}: ${val(!!d.hit)}, … }\n}`;
  }
  function answer(d, name) {
    const b = d.body || {}, who = esc(name);
    if (d.status === 404) return `<p>I couldn't find ${who} on Modrinth or CurseForge. Is the username spelled right?</p>`;
    if (d.status !== 200) return "<p>Modrinth and CurseForge aren't answering right now. Ask again in a minute.</p>";
    const on = [b.modrinth?.found && `${n(b.modrinth.downloads)} on Modrinth`, b.curseforge?.found && `${n(b.curseforge.downloads)} on CurseForge`].filter(Boolean);
    // The same project on both platforms counts once, with both download counts added up.
    const by = new Map();
    for (const p of [...(b.modrinth?.top_projects || []), ...(b.curseforge?.top_projects || [])]) {
      const key = String(p.name).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      by.set(key, { name: p.name, downloads: (by.get(key)?.downloads || 0) + (p.downloads || 0) });
    }
    const top = [...by.values()].sort((x, y) => y.downloads - x.downloads).slice(0, 3);
    return `<p>${who} has <b>${n(b.total_downloads)}</b> downloads${on.length > 1 ? `: ${on.join(" and ")}` : ` on ${b.modrinth?.found ? "Modrinth" : "CurseForge"}`}.`
      + (top.length ? `${top.length > 1 ? " Their biggest projects:" : " Their biggest project:"}</p><ol class="top">${top.map(p => `<li><span>${esc(p.name)}</span><b>${n(p.downloads)}</b></li>`).join("")}</ol>` : "</p>");
  }
  const status = d => d.status === 200 ? "200 OK" : String(d.status);
  return { json, answer, status };
}
const R = previewRender();

// Shown until the example creator's real numbers are in the cache.
const FALLBACK = { status: 200, hit: false, body: {
  username: EXAMPLE_USER, total_downloads: 117144, total_stars: 117,
  modrinth: { found: true, downloads: 48768, stars: 86, top_projects: [{ name: "Better MC Screenshots", downloads: 42813 }] },
  curseforge: { found: true, downloads: 68376, stars: 31, top_projects: [] },
  // (CurseForge projects appear once the real answer is cached)
} };

const ICON_API = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/></svg>`;
const ICON_MCP = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.5v5M15 2.5v5M6 7.5h12v3.5a6 6 0 0 1-12 0zM12 17v4.5"/></svg>`; // plug: it connects to your assistant

// Two tiles under the search form on the home page. Typing a username (and pausing) loads that creator's
// real answer into both previews; the lookup is flagged as a preview so it is not counted in users.json.
export function devPanel(origin, example) {
  const d = example || FALLBACK, name = EXAMPLE_USER, path = encodeURIComponent(name);
  const preJs = JSON.stringify({ d, name }).replace(/</g, "\\u003c");
  return `<div class="tiles" aria-label="For developers">
<section class="tile">
<header><span class="ico">${ICON_API}</span><div><h2>JSON API</h2><p>Any creator's downloads, stars and top projects in one request. No key needed.</p></div></header>
<div class="win" aria-live="polite"><div class="bar"><span class="path">GET /api/v1/creator/<span data-path>${esc(path)}</span></span><span class="st ${d.status === 200 ? "ok" : "bad"}" data-status>${R.status(d)}</span></div><pre data-json>${R.json(d)}</pre></div>
${preHtml(`curl ${origin}/api/v1/creator/`, path)}
<a class="doclink" href="/docs/api">Read the API docs</a>
</section>
<section class="tile">
<header><span class="ico">${ICON_MCP}</span><div><h2>MCP server</h2><p>Ask Claude or another assistant about downloads, and it looks them up here.</p></div></header>
<div class="chat" aria-live="polite"><p class="q">How many downloads does <span data-name>${esc(name)}</span> have?</p>
<p class="tool"><b>get_creator_stats</b> <span data-args>${esc(JSON.stringify({ username: name }))}</span></p>
<div class="a" data-answer>${R.answer(d, name)}</div></div>
${preHtml(`claude mcp add --transport http creatorstats ${origin}/mcp`)}
<a class="doclink" href="/docs/mcp">Read the MCP docs</a>
</section>
</div>
<script>(()=>{const R=(${previewRender})(),ex=${preJs},T=document.querySelector(".tiles");if(!T)return;
const q=s=>T.querySelector(s),i=document.querySelector('form input[name="name"]'),c=document.querySelector('form input[name="cf"]');
const label=n=>{T.querySelectorAll("[data-path]").forEach(e=>e.textContent=encodeURIComponent(n));q("[data-name]").textContent=n;q("[data-args]").textContent=JSON.stringify({username:n})};
const show=(d,n)=>{label(n);q("[data-json]").innerHTML=R.json(d);const s=q("[data-status]");s.textContent=R.status(d);s.className="st "+(d.status===200?"ok":"bad");q("[data-answer]").innerHTML=R.answer(d,n)};
let t,ac;
const run=()=>{clearTimeout(t);ac&&ac.abort();const v=i.value.trim();
if(v.length<2){T.classList.remove("busy");return show(ex.d,ex.name)}
label(v);T.classList.add("busy");
t=setTimeout(async()=>{const my=ac=new AbortController();const cf=c&&c.value.trim();
try{const r=await fetch("/api/v1/creator/"+encodeURIComponent(v)+(cf&&cf!==v?"?cf="+encodeURIComponent(cf):""),{headers:{"X-Preview":"1"},signal:my.signal});
show({status:r.status,body:await r.json(),hit:r.headers.get("X-Cache")==="HIT"},v)}
catch(e){if(e.name!=="AbortError")show({status:502,body:{error:"Could not reach CreatorStats."}},v)}
finally{if(ac===my)T.classList.remove("busy")}},600)};
i&&i.addEventListener("input",run);c&&c.addEventListener("input",run);if(i&&i.value.trim())run()})()</script>${COPY_JS}`;
}
// A one-line command with a Copy button; \`live\` is the part that follows the typed username.
const preHtml = (text, live) => `<div class="pre"><pre><code>${esc(text)}${live != null ? `<span data-path>${esc(live)}</span>` : ""}</code></pre><button type="button">Copy</button></div>`;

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
