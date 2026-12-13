// /docs/api: the public JSON API.
import type { Metadata, Viewport } from "next";
import CodeBlock from "@/components/CodeBlock";
import DocsHeader, { cacheText } from "@/components/DocsHeader";
import NavLink from "@/components/NavLink";
import { API_TTL } from "@/lib/api";
import { EXAMPLE_USER } from "@/lib/example";
import { RATE } from "@/lib/rate-limit";
import { origin } from "@/lib/site";
import { visit } from "@/lib/visitors";

export const metadata: Metadata = {
  title: "Free JSON API for Modrinth & CurseForge creator stats · CreatorStats",
  description: "Get any creator's or project's Modrinth and CurseForge downloads as JSON. No key needed, CORS on, cached for an hour, 60 requests a minute.",
  openGraph: { siteName: "CreatorStats", title: "CreatorStats JSON API", description: "Get any creator's or project's Modrinth and CurseForge downloads as JSON. No key needed, CORS on, cached for an hour, 60 requests a minute." },
  twitter: { title: "CreatorStats JSON API", description: "Get any creator's or project's Modrinth and CurseForge downloads as JSON. No key needed, CORS on, cached for an hour, 60 requests a minute." },
};
export const viewport: Viewport = { themeColor: "#1bd96a" };

const EXAMPLE = `{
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
}`;

const TOO_MANY = `HTTP/1.1 429 Too Many Requests
Retry-After: 7

{
  "error": "Too many requests. Try again in 7 seconds.",
  "retry_after": 7,
  "limit_per_minute": ${RATE.api}
}`;

export default async function ApiDocs() {
  await visit();
  const base = `${await origin()}/api/v1`;
  return (
    <>
      <DocsHeader active="api" />
      <article className="doc">
        <p className="lead">Read-only JSON. No key, no sign-up, and any website can call it from the browser.</p>
        <CodeBlock code={`curl ${base}/creator/${EXAMPLE_USER}`} />

        <h2>Creator</h2>
        <h3><span className="method">GET</span>/api/v1/creator/{"{username}"}</h3>
        <p>Downloads and stars on both platforms, plus the top 5 projects on each, sorted by downloads.</p>
        <table className="params">
          <thead><tr><th>Parameter</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>username</code></td><td>Modrinth username. Also used for CurseForge unless <code>cf</code> is set.</td></tr>
            <tr><td><code>cf</code></td><td>Optional. CurseForge username, when it differs.</td></tr>
          </tbody>
        </table>
        <CodeBlock code={EXAMPLE} />

        <h2>Project</h2>
        <h3><span className="method">GET</span>/api/v1/project/{"{platform}"}/{"{id}"}</h3>
        <p>One project on both platforms, with downloads for its 5 latest versions on each. The same project on the other platform is found by name, from the author&apos;s projects there.</p>
        <table className="params">
          <thead><tr><th>Parameter</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>platform</code></td><td><code>modrinth</code> or <code>curseforge</code>.</td></tr>
            <tr><td><code>id</code></td><td>Modrinth slug or id, or the numeric CurseForge project id.</td></tr>
            <tr><td><code>twin</code></td><td>Optional. Id of the same project on the other platform, or <code>none</code> to leave it out.</td></tr>
          </tbody>
        </table>
        <CodeBlock code={`curl ${base}/project/modrinth/better-mc-screenshots`} />
        <p>Each version in <code>latest_versions</code> has <code>name</code>, <code>downloads</code>, <code>date</code>, <code>minecraft</code>, <code>loaders</code>, <code>type</code> and <code>url</code>.</p>

        <p>The same numbers as README badges, with an editor, are on the <NavLink href="/docs/badges">Badges</NavLink> tab.</p>

        <h2>Caching</h2>
        <p>{cacheText(API_TTL / 3600000)}</p>
        <p>Every answer says when it was stored in <code>cache.cached_at</code> and when it will be looked up again in <code>cache.expires_at</code>. The same information is in the <code>X-Cache</code> (<code>HIT</code> or <code>MISS</code>), <code>Age</code> and <code>Cache-Control</code> headers.</p>

        <h2>Rate limits</h2>
        <p>Each client can make {RATE.api} requests a minute. Short bursts are fine: the allowance refills steadily rather than all at once at the end of a minute. Over the limit, the API answers <code>429 Too Many Requests</code> with a <code>Retry-After</code> header giving the seconds to wait.</p>
        <p>Every answer carries <code>X-RateLimit-Limit</code>, <code>X-RateLimit-Remaining</code> and <code>X-RateLimit-Reset</code>, the seconds until the full allowance is back.</p>
        <CodeBlock code={TOO_MANY} />

        <h2>Errors</h2>
        <p>Errors come back as <code>{"{ \"error\": \"…\" }"}</code> with a status code:</p>
        <ul>
          <li><code>400</code> a parameter is missing or wrong.</li>
          <li><code>404</code> no such creator or project.</li>
          <li><code>502</code> Modrinth or CurseForge could not be reached. Try again in a minute.</li>
        </ul>
        <p>The older <code>/api/{"{username}"}</code> address still works and returns the raw format the site uses internally. New code should use <code>/api/v1</code>.</p>
      </article>
    </>
  );
}
