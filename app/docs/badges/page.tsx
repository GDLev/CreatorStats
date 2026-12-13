// /docs/badges: README badges, with an editor. ?name=&cf= or ?project=<mr|cf>/<id>&twin= fill it in
// (the "Customize" link on profile and project pages).
import type { Metadata, Viewport } from "next";
import BadgeEditor, { type BadgeStart } from "@/components/BadgeEditor";
import DocsHeader from "@/components/DocsHeader";
import { EXAMPLE_USER } from "@/lib/example";
import { query, type SearchParams } from "@/lib/route";
import { origin } from "@/lib/site";
import { visit } from "@/lib/visitors";

export const metadata: Metadata = {
  title: "Download badges for your README · CreatorStats",
  description: "Make a Modrinth & CurseForge downloads badge for your GitHub README: pick a creator or project, downloads or stars and a style, then copy Markdown or HTML.",
  openGraph: { siteName: "CreatorStats", title: "CreatorStats badges", description: "Make a Modrinth & CurseForge downloads badge for your GitHub README: pick a creator or project, downloads or stars and a style, then copy Markdown or HTML." },
  twitter: { title: "CreatorStats badges", description: "Make a Modrinth & CurseForge downloads badge for your GitHub README: pick a creator or project, downloads or stars and a style, then copy Markdown or HTML." },
};
export const viewport: Viewport = { themeColor: "#1bd96a" };

function startFrom(sp: SearchParams): BadgeStart {
  const s = (k: string) => (query(sp, k) || "").trim().slice(0, 80);
  const m = s("project").match(/^(mr|cf)\/(.+)$/);
  if (m) return { kind: "project", name: EXAMPLE_USER, cf: "", platform: m[1] as "mr" | "cf", id: m[2], twin: s("twin") };
  return { kind: "creator", name: s("name") || EXAMPLE_USER, cf: s("cf"), platform: "mr", id: "", twin: "" };
}

export default async function BadgeDocs({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await visit();
  const sp = await searchParams, o = await origin(), start = startFrom(sp);
  return (
    <>
      <DocsHeader active="badges" />
      <article className="doc">
        <p className="lead">Show your downloads in a README, on a mod page or on your own site. Pick what the badge shows, then copy it.</p>
        <BadgeEditor key={JSON.stringify(start)} origin={o} start={start} />

        <h2>Addresses</h2>
        <h3><span className="method">GET</span>/badge/{"{username}"}.svg</h3>
        <p>A creator&apos;s downloads on both platforms. <code>?cf=</code> sets the CurseForge name when it differs, <code>?platform=modrinth</code> or <code>?platform=curseforge</code> counts one platform only.</p>
        <h3><span className="method">GET</span>/badge/p/{"{mr|cf}"}/{"{id}"}.svg</h3>
        <p>One project. Name its twin on the other platform to add both together: <code>?cf=</code> with the CurseForge id on a Modrinth project, <code>?mr=</code> with the Modrinth slug on a CurseForge one.</p>
        <table className="params">
          <thead><tr><th>Option</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>metric</code></td><td><code>downloads</code> (default) or <code>stars</code>.</td></tr>
            <tr><td><code>format</code></td><td><code>full</code> for the whole number (118,095) instead of the short one (118k).</td></tr>
            <tr><td><code>style</code></td><td><code>flat</code> (default) or <code>flat-square</code>.</td></tr>
            <tr><td><code>label</code></td><td>Text on the left, up to 40 characters.</td></tr>
          </tbody>
        </table>
        <p>Badges are updated every hour, from the same cache as the <a href="/docs/api">JSON API</a>. A name nobody has gives a grey <code>not found</code> badge rather than a broken image.</p>
      </article>
    </>
  );
}
