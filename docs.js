// Home-page MCP block (plus a quiet link to the API docs), and the /docs/api, /docs/mcp pages.
import { API_TTL, RATE } from "./api.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const HOURS = API_TTL / 3600000;
export const EXAMPLE_USER = "GDLev";

export const DOCS_CSS = `
:root{--mono:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;--code:color-mix(in srgb,var(--ink) 5%,var(--card))}
code,pre{font-family:var(--mono);font-size:12.5px}
/* Home: one block for the MCP server under the search, and a quiet line for the API */
.mcp{position:relative;z-index:2;margin-top:32px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:stretch;padding:24px;
  border:1px solid var(--line);border-radius:14px;background:color-mix(in srgb,var(--card) 88%,transparent);
  -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.mcp-text{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:12px;min-width:0}
.ico{display:grid;place-items:center;flex:none;aspect-ratio:1;width:38px;height:38px;border-radius:10px;background:var(--code);color:var(--ink)}
.ico svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mcp h2{margin:4px 0 0;font-size:21px;line-height:1.25;letter-spacing:-.02em}
.mcp-text p{margin:0;font-size:15px;line-height:1.5;color:var(--mute)}
.mcp .pre{margin:4px 0 0;align-self:stretch}
.mcp .pre pre{padding:9px 72px 9px 12px;white-space:pre;overflow-x:auto;scrollbar-width:none;
  -webkit-mask-image:linear-gradient(to right,#000 calc(100% - 96px),transparent calc(100% - 66px));mask-image:linear-gradient(to right,#000 calc(100% - 96px),transparent calc(100% - 66px))}
.mcp .pre pre::-webkit-scrollbar{display:none}
.mcp .pre button{top:50%;transform:translateY(-50%);opacity:1}
.prov{position:relative;display:flex;align-items:baseline;gap:10px;margin-top:2px;font-size:13px;color:var(--mute)}
.prov span{font-weight:600;color:var(--ink)}
.prov-btn{padding:0;border:0;background:none;font:inherit;font-size:13px;color:var(--mute);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px;cursor:pointer}
.prov-btn:hover,.prov-btn[aria-expanded="true"]{color:var(--ink);text-decoration-color:currentColor}
.prov-btn:focus{outline:none}
.prov-btn:focus-visible,.prov-list button:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:4px}
/* The picker floats over the page, so nothing below it moves. It grows from the link that opened it. */
.prov-list{position:absolute;z-index:20;top:calc(100% + 8px);left:0;width:200px;padding:5px;display:flex;flex-direction:column;
  border:1px solid var(--line);border-radius:12px;background:var(--card);box-shadow:0 12px 32px -8px rgb(0 0 0/.35),0 2px 6px rgb(0 0 0/.12);
  opacity:0;visibility:hidden;transform:translateY(-4px) scale(.97);transform-origin:top left;
  transition:opacity .14s ease,transform .14s ease,visibility 0s linear .14s}
.prov-list.open{opacity:1;visibility:visible;transform:none;transition:opacity .18s ease,transform .22s cubic-bezier(.2,.9,.3,1.2),visibility 0s}
.prov-list button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:8px 10px;font:inherit;font-size:14px;font-weight:500;
  text-align:left;border:0;border-radius:8px;background:transparent;color:var(--ink);cursor:pointer}
.prov-list button:hover{background:color-mix(in srgb,var(--ink) 7%,transparent)}
.prov-list button:focus{outline:none}
.prov-list svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:0}
.prov-list button[aria-pressed="true"] svg{opacity:1}
@media (prefers-reduced-motion:reduce){.prov-list,.prov-list.open{transition:none}}
.doclink{font-size:14px;font-weight:600;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:4px;text-decoration-thickness:2px;transition:text-decoration-color .15s}
.doclink:hover{text-decoration-color:currentColor}
.doclink:focus-visible{outline:2px solid var(--focus);outline-offset:3px;border-radius:3px}
.chat{display:flex;flex-direction:column;justify-content:center;gap:10px;padding:18px;min-width:0;min-height:100%;border-radius:12px;background:var(--code);transition:opacity .2s}
.mcp.busy .chat{opacity:.5}
.chat p{margin:0;font-size:15px;line-height:1.45}
.chat .q,.chat .a p{max-width:90%;padding:9px 14px;border-radius:16px}
.chat .q{align-self:flex-end;border-bottom-right-radius:5px;background:var(--ink);color:var(--bg)}
.chat .a{display:flex}.chat .a p{border-bottom-left-radius:5px;background:var(--card);border:1px solid var(--line)}
.chat .a b{font-size:17px;font-variant-numeric:tabular-nums}
.devnote{margin:16px 0 0;font-size:12px;color:var(--mute);opacity:.6;transition:opacity .15s}
.devnote:hover,.devnote:focus-within{opacity:1}
.devnote a{color:var(--mute);text-underline-offset:3px}.devnote a:hover{color:var(--ink)}
@media (max-width:720px){.mcp{grid-template-columns:1fr;gap:20px;padding:18px}}
/* Docs */
.dtabs{display:flex;gap:4px;margin:4px 0 8px;padding:4px;width:max-content;border:1px solid var(--line);border-radius:10px;background:var(--card)}
.dtabs a{padding:6px 14px;border-radius:7px;font-size:14px;font-weight:600;color:var(--mute);text-decoration:none}
.dtabs a:hover{color:var(--ink)}.dtabs a[aria-current]{background:var(--ink);color:var(--bg)}
.dtabs a:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
/* Docs use the same page column as profiles: header, tabs and text all share its margins. */
.dhead{margin:28px 0 18px;align-items:center}
.dhead .ico{width:64px;height:64px;border-radius:16px}.dhead .ico svg{width:32px;height:32px;stroke-width:1.7}
.dhead .uname{font-size:30px}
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

// Renders the chat preview. Self-contained: the same source runs on the server (first paint) and in the
// browser (after typing), via Function.prototype.toString.
function previewRender() {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = v => Number(v || 0).toLocaleString("en-US");
  function answer(d, name) {
    const b = d.body || {}, who = esc(name);
    if (d.status === 404) return `<p>I can't find ${who}.</p>`;
    if (d.status !== 200) return "<p>Try again in a minute.</p>";
    return `<p>${who} has <b>${n(b.total_downloads)}</b> downloads.</p>`;
  }
  return { answer };
}
const R = previewRender();

// Shown until the example creator's real numbers are in the cache.
const FALLBACK = { status: 200, hit: false, body: {
  username: EXAMPLE_USER, total_downloads: 117144, total_stars: 117,
  modrinth: { found: true, downloads: 48768, stars: 86, top_projects: [{ name: "Better MC Screenshots", downloads: 42813 }] },
  curseforge: { found: true, downloads: 68376, stars: 31, top_projects: [] },
  // (CurseForge projects appear once the real answer is cached)
} };

const ICON_MCP = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2.5v5M15 2.5v5M6 7.5h12v3.5a6 6 0 0 1-12 0zM12 17v4.5"/></svg>`; // plug: it connects to your assistant

// Under the search form on the home page: the MCP server, with a live chat preview, then one quiet line
// pointing developers at the API docs. Typing a username (and pausing) loads that creator into the chat;
// the lookup is flagged as a preview so it is not counted in users.json.
// Where to add the MCP server, for the "Change provider" picker on the home page. Each gives the line to copy
// and one sentence saying where it goes.
const PROVIDERS = [
  { id: "claude-code", name: "Claude Code", say: "Add CreatorStats to Claude Code. Then just ask.", text: u => `claude mcp add --transport http creatorstats ${u}` },
  { id: "claude", name: "Claude app", say: "In Claude, open Settings, then Connectors, and add a custom connector with this address.", text: u => u },
  { id: "chatgpt", name: "ChatGPT", say: "In ChatGPT, turn on developer mode in Settings, then add a connector with this address.", text: u => u },
  { id: "codex", name: "Codex", say: "Add CreatorStats to Codex. Then just ask.", text: u => `codex mcp add creatorstats --url ${u}` },
  { id: "gemini", name: "Gemini CLI", say: "Add CreatorStats to Gemini CLI. Then just ask.", text: u => `gemini mcp add --transport http creatorstats ${u}` },
  { id: "vscode", name: "VS Code", say: "Add CreatorStats to VS Code. Then just ask in Copilot chat.", text: u => `code --add-mcp '{"name":"creatorstats","type":"http","url":"${u}"}'` },
  { id: "cursor", name: "Cursor", say: "Paste this into ~/.cursor/mcp.json. Then just ask.", text: u => `{"mcpServers":{"creatorstats":{"url":"${u}"}}}` },
];
const providersJs = () => `[${PROVIDERS.map(p => `{id:${JSON.stringify(p.id)},name:${JSON.stringify(p.name)},say:${JSON.stringify(p.say)},text:${p.text}}`).join(",")}]`.replace(/</g, "\\u003c");

export function devPanel(origin, example) {
  const d = example || FALLBACK, name = EXAMPLE_USER;
  const preJs = JSON.stringify({ d, name }).replace(/</g, "\\u003c");
  return `<section class="mcp" aria-labelledby="mcp-h" data-hero="/docs/mcp">
<div class="mcp-text"><span class="ico" data-hero-img>${ICON_MCP}</span>
<h2 id="mcp-h" data-hero-title>Ask AI about any creator</h2>
<p data-prov-say>${esc(PROVIDERS[0].say)}</p>
<div class="prov"><span data-prov-name>${esc(PROVIDERS[0].name)}</span><button type="button" class="prov-btn" aria-expanded="false" aria-controls="prov-list">Change provider</button>
<div class="prov-list" id="prov-list" role="group" aria-label="Provider" inert>${PROVIDERS.map((p, i) => `<button type="button" data-prov="${p.id}" aria-pressed="${i === 0}">${esc(p.name)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join("")}</div></div>
${pre(PROVIDERS[0].text(`${origin}/mcp`))}
<a class="doclink" href="/docs/mcp">How to set it up</a></div>
<div class="chat" aria-live="polite"><p class="q">How many downloads does <span data-name>${esc(name)}</span> have?</p>
<div class="a" data-answer>${R.answer(d, name)}</div></div>
</section>
<script>(()=>{const M=document.querySelector(".mcp");if(!M)return;const url=${JSON.stringify(origin + "/mcp")},P=${providersJs()};
const btn=M.querySelector(".prov-btn"),list=M.querySelector(".prov-list"),code=M.querySelector(".pre code");
const pick=(id,save)=>{const p=P.find(x=>x.id===id)||P[0];code.textContent=p.text(url);M.querySelector("[data-prov-name]").textContent=p.name;
M.querySelector("[data-prov-say]").textContent=p.say;list.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.prov===p.id));
if(save)try{localStorage.setItem("cs-provider",p.id)}catch{}};
const isOpen=()=>list.classList.contains("open");
const close=kb=>{if(!isOpen())return;list.classList.remove("open");list.inert=true;btn.setAttribute("aria-expanded","false");if(kb)btn.focus()};
const open=kb=>{list.inert=false;list.classList.add("open");btn.setAttribute("aria-expanded","true");if(kb)list.querySelector('[aria-pressed="true"]').focus()};
btn.onclick=e=>isOpen()?close(e.detail===0):open(e.detail===0);
list.onclick=e=>{const b=e.target.closest("button");if(!b)return;pick(b.dataset.prov,true);close(e.detail===0)};
list.onkeydown=e=>{const bs=[...list.querySelectorAll("button")],i=bs.indexOf(document.activeElement);
if(e.key==="Escape"){e.preventDefault();close(true)}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();bs[(i+(e.key==="ArrowDown"?1:bs.length-1))%bs.length].focus()}};
const out=e=>{if(isOpen()&&!e.target.closest(".prov"))close(false)};document.addEventListener("pointerdown",out);
M.addEventListener("focusout",e=>{if(isOpen()&&!(e.relatedTarget&&e.relatedTarget.closest(".prov")))close(false)});
try{const s=localStorage.getItem("cs-provider");s&&pick(s,false)}catch{}})()</script>
<p class="devnote">Are you a dev? <a href="/docs/api">See the API docs here</a></p>
<script>(()=>{const R=(${previewRender})(),ex=${preJs},M=document.querySelector(".mcp");if(!M)return;
const q=s=>M.querySelector(s),i=document.querySelector('form input[name="name"]'),c=document.querySelector('form input[name="cf"]');
const label=n=>{q("[data-name]").textContent=n};
const show=(d,n)=>{label(n);q("[data-answer]").innerHTML=R.answer(d,n)};
let t,ac;
const run=()=>{clearTimeout(t);ac&&ac.abort();const v=i.value.trim();
if(v.length<2){M.classList.remove("busy");return show(ex.d,ex.name)}
label(v);M.classList.add("busy");
t=setTimeout(async()=>{const my=ac=new AbortController();const cf=c&&c.value.trim();
try{const r=await fetch("/api/v1/creator/"+encodeURIComponent(v)+(cf&&cf!==v?"?cf="+encodeURIComponent(cf):""),{headers:{"X-Preview":"1"},signal:my.signal});
show({status:r.status,body:await r.json()},v)}
catch(e){if(e.name!=="AbortError")show({status:502,body:{}},v)}
finally{if(ac===my)M.classList.remove("busy")}},600)};
i&&i.addEventListener("input",run);c&&c.addEventListener("input",run);if(i&&i.value.trim())run()})()</script>${COPY_JS}`;
}

// Docs header: icon and title in the same place as a project's header, so links that carry an icon and a
// title (the home MCP block) fly into it the way a project row does.
const ICON_API = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/></svg>`;
const DOC_TITLES = { api: ["JSON API", ICON_API], mcp: ["Ask AI about any creator", ICON_MCP] };
const head = (active) => `<h1><a href="/" style="text-decoration:none">CreatorStats</a></h1>
<div class="head dhead"><span class="ico">${DOC_TITLES[active][1]}</span><div><div class="uname">${DOC_TITLES[active][0]}</div></div></div>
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
${pre(`curl ${base}/project/modrinth/better-mc-screenshots`)}
<p>Each version in <code>latest_versions</code> has <code>name</code>, <code>downloads</code>, <code>date</code>, <code>minecraft</code>, <code>loaders</code>, <code>type</code> and <code>url</code>.</p>

<h2>Caching</h2>
<p>${cacheText}</p>
<p>Every answer says when it was stored in <code>cache.cached_at</code> and when it will be looked up again in <code>cache.expires_at</code>. The same information is in the <code>X-Cache</code> (<code>HIT</code> or <code>MISS</code>), <code>Age</code> and <code>Cache-Control</code> headers.</p>

<h2>Rate limits</h2>
<p>Each client can make ${RATE.api} requests a minute. Short bursts are fine: the allowance refills steadily rather than all at once at the end of a minute. Over the limit, the API answers <code>429 Too Many Requests</code> with a <code>Retry-After</code> header giving the seconds to wait.</p>
<p>Every answer carries <code>X-RateLimit-Limit</code>, <code>X-RateLimit-Remaining</code> and <code>X-RateLimit-Reset</code>, the seconds until the full allowance is back.</p>
${pre(`HTTP/1.1 429 Too Many Requests
Retry-After: 7

{
  "error": "Too many requests. Try again in 7 seconds.",
  "retry_after": 7,
  "limit_per_minute": ${RATE.api}
}`)}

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
<li>How many downloads did the last five Better MC Screenshots versions get?</li></ul>

<h2>Caching</h2>
<p>The MCP server and the JSON API share one cache. ${cacheText}</p>

<h2>Rate limits</h2>
<p>Each client can send ${RATE.mcp} messages a minute; a batch counts each message in it. Over the limit, the server answers <code>429 Too Many Requests</code> with a <code>Retry-After</code> header and a JSON-RPC error saying how long to wait. The MCP server and the JSON API have separate limits.</p>

<h2>Details</h2>
<p>Streamable HTTP transport, stateless: every request is a JSON-RPC <code>POST</code> answered with plain JSON, with no session and no event stream. Supported protocol versions: 2025-11-25, 2025-06-18, 2025-03-26 and 2024-11-05.</p>
${pre(`curl -s ${url} \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_creator_stats","arguments":{"username":"${EXAMPLE_USER}"}}}'`)}
</article>${COPY_JS}`;
}
