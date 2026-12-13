// /compare/<a>/<b>?cfa=…&cfb=…: two creators side by side. /compare and /compare/<a> ask for the missing name;
// /compare?a=…&b=… (the form without JavaScript) redirects to the clean address.
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Metadata, Viewport } from "next";
import CompareForm from "@/components/CompareForm";
import CopyButton from "@/components/CopyButton";
import { LinkIcon } from "@/components/icons";
import NavLink from "@/components/NavLink";
import { SiteTitle } from "@/components/SiteTitle";
import { fmt } from "@/lib/format";
import { comparePath, profilePath } from "@/lib/paths";
import { displayName, LABEL, stats, type CreatorSide, type Stats } from "@/lib/platforms";
import { query, segment, type SearchParams } from "@/lib/route";
import { recordUser } from "@/lib/users";
import { compareImageUrl } from "@/lib/og";
import { origin } from "@/lib/site";
import { visit } from "@/lib/visitors";
import { compareDescription } from "@/lib/seo";

type Props = { params: Promise<{ names?: string[] }>; searchParams: Promise<SearchParams> };

async function read(props: Props) {
  const names = ((await props.params).names || []).map(n => segment(n).trim().slice(0, 64)), sp = await props.searchParams;
  const a = names[0] || "", b = names[1] || "";
  return { a, b, cfa: (query(sp, "cfa") || a).slice(0, 64), cfb: (query(sp, "cfb") || b).slice(0, 64), sp, extra: names.length > 2 };
}

const load = cache((name: string, cf: string) => stats(name, cf));
const missing = (s: Stats) => !s.mr.found && !s.cf.found;

export const viewport: Viewport = { themeColor: "#1bd96a" };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { a, b, cfa, cfb } = await read(props);
  if (!a || !b) {
    const description = "Put two Minecraft creators side by side: total downloads, Modrinth and CurseForge numbers, stars, projects and their most downloaded mod.";
    return {
      title: "Compare two creators' Modrinth & CurseForge downloads · CreatorStats", description,
      openGraph: { siteName: "CreatorStats", title: "Compare creators · CreatorStats", description },
    };
  }
  const [sa, sb] = await Promise.all([load(a, cfa), load(b, cfb)]);
  const na = displayName(sa, a), nb = displayName(sb, b);
  const same = (cf: string, typed: string, shown: string) => (cf.toLowerCase() === typed.toLowerCase() ? shown : cf);
  const o = await origin(), img = compareImageUrl(o, na, same(cfa, a, na), nb, same(cfb, b, nb));
  const title = `${na} vs ${nb}: Modrinth & CurseForge downloads`, description = compareDescription(na, sa, nb, sb);
  return {
    title: `${na} vs ${nb} · CreatorStats`,
    description,
    openGraph: {
      siteName: "CreatorStats", title, description, url: `${o}${comparePath(a, cfa, b, cfb)}`,
      images: [{ url: img, type: "image/png", width: 1200, height: 630, alt: `${na} and ${nb} compared: downloads on Modrinth and CurseForge` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [img] },
    robots: { index: false },
  };
}

type Row = { label: string; a: number | null; b: number | null };

function topProject(s: Stats) {
  const all = [...(s.mr.found ? s.mr.top : []), ...(s.cf.found ? s.cf.top : [])];
  return all.sort((x, y) => y.downloads - x.downloads)[0] || null;
}

const side = (d: CreatorSide, key: "total" | "stars" | "count") => (d.found ? d[key] : null);
const sum = (x: number | null, y: number | null) => (x == null && y == null ? null : (x || 0) + (y || 0));

function Person({ name, cf, s, k }: { name: string; cf: string; s: Stats; k: "a" | "b" }) {
  const avatar = s.mr.found ? s.mr.avatar : null;
  const typed = name;
  name = displayName(s, name);
  if (cf.toLowerCase() === typed.toLowerCase()) cf = ""; // same name on CurseForge: no ?cf= in the link
  return (
    <div className={`cmp-who ${k}`}>
      {avatar ? <img src={avatar} alt="" /> : <span className="cmp-ph" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>}
      <div>
        <NavLink className="cmp-name" href={profilePath(name, cf)}>{name}</NavLink>
        <div className="cmp-total">{missing(s) ? "Not found" : `${fmt(s.total)} downloads`}</div>
      </div>
    </div>
  );
}

export default async function Compare(props: Props) {
  const { a, b, cfa, cfb, sp, extra } = await read(props);
  // The form without JavaScript, or a longer path: go to the clean address.
  const qa = query(sp, "a")?.trim(), qb = query(sp, "b")?.trim();
  if (!a && (qa || qb)) redirect(comparePath(qa || qb, query(sp, qa ? "cfa" : "cfb")?.trim() || "", qa && qb ? qb : "", query(sp, "cfb")?.trim() || ""));
  if (extra) redirect(comparePath(a, cfa, b, cfb));

  const head = (
    <>
      <SiteTitle />
      <p className="sub">Compare two creators&apos; Modrinth + CurseForge downloads.</p>
    </>
  );
  if (!a || !b) return <>{head}<CompareForm a={a} cfa={cfa} /></>;

  const [sa, sb] = await Promise.all([load(a, cfa), load(b, cfb)]);
  for (const [n, c, s] of [[a, cfa, sa], [b, cfb, sb]] as const) if (!missing(s)) recordUser(n, c, s, "page");
  await visit([a, b]);
  const na = displayName(sa, a), nb = displayName(sb, b);

  const rows: Row[] = [
    { label: "Total downloads", a: missing(sa) ? null : sa.total, b: missing(sb) ? null : sb.total },
    { label: `${LABEL.mr} downloads`, a: side(sa.mr, "total"), b: side(sb.mr, "total") },
    { label: `${LABEL.cf} downloads`, a: side(sa.cf, "total"), b: side(sb.cf, "total") },
    { label: "Stars", a: sa.stars, b: sb.stars },
    { label: "Projects", a: sum(side(sa.mr, "count"), side(sa.cf, "count")), b: sum(side(sb.mr, "count"), side(sb.cf, "count")) },
  ];
  const ta = missing(sa) ? 0 : sa.total, tb = missing(sb) ? 0 : sb.total, share = ta + tb ? ta / (ta + tb) : 0.5;
  const pa = topProject(sa), pb = topProject(sb);
  // Percent of all downloads; a sliver reads "<1%", not "0%".
  const pct = (x: number) => (x > 0 && x < 0.005 ? "<1%" : x < 1 && x > 0.995 ? ">99%" : `${Math.round(x * 100)}%`);
  const lead = (r: Row) => (r.a == null || r.b == null || r.a === r.b ? null : r.a > r.b ? "a" : "b");
  const unreachable = [sa, sb].some(s => s.mr.error || s.cf.error);

  return (
    <>
      {head}
      <CompareForm a={a} b={b} cfa={cfa} cfb={cfb} />
      <section className="cmp">
        <div className="cmp-top">
          <Person name={a} cf={cfa} s={sa} k="a" />
          <Person name={b} cf={cfb} s={sb} k="b" />
        </div>
        {ta > 0 && tb > 0 && (
          <div className="cmp-bar" role="img" aria-label={`${na} has ${pct(share)} of the downloads, ${nb} ${pct(1 - share)}`}>
            <i className="a" style={{ flexGrow: share }} />
            <i className="b" style={{ flexGrow: 1 - share }} />
          </div>
        )}
        {ta > 0 && tb > 0 && (
          <div className="cmp-pct" aria-hidden="true"><span className="a">{pct(share)}</span><span className="b">{pct(1 - share)}</span></div>
        )}
        <table className="cmp-table">
          <thead><tr><th scope="col"><span className="vh">Stat</span></th><th scope="col">{na}</th><th scope="col">{nb}</th></tr></thead>
          <tbody>
            {rows.map(r => {
              const l = lead(r);
              return (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td className={l === "a" ? "a win" : "a"}>{fmt(r.a)}</td>
                  <td className={l === "b" ? "b win" : "b"}>{fmt(r.b)}</td>
                </tr>
              );
            })}
            <tr>
              <th scope="row">Most downloaded</th>
              <td>{pa ? <><NavLink href={pa.page}>{pa.name}</NavLink><span className="cmp-sub">{fmt(pa.downloads)}</span></> : "—"}</td>
              <td>{pb ? <><NavLink href={pb.page}>{pb.name}</NavLink><span className="cmp-sub">{fmt(pb.downloads)}</span></> : "—"}</td>
            </tr>
          </tbody>
        </table>
        <div className="cmp-acts"><CopyButton className="hact" text={`${await origin()}${comparePath(a, cfa, b, cfb)}`} label={<><LinkIcon />Copy link</>} /></div>
        {unreachable && <p className="cmp-note">Modrinth or CurseForge didn&apos;t answer, so some numbers are missing. Try again in a minute.</p>}
      </section>
    </>
  );
}
