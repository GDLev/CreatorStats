// The owner's stats page: people who used the site (data/visitors.json), searches (data/views.txt) and who has
// been looked up (data/users.json).
// proxy.ts asks for the password (ADMIN_TOKEN); the page checks it again and is never cached or indexed.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import NavLink from "@/components/NavLink";
import { SiteTitle } from "@/components/SiteTitle";
import { adminAllowed } from "@/lib/admin";
import { fmt } from "@/lib/format";
import { profilePath } from "@/lib/paths";
import { allUsers, type Entry } from "@/lib/users";
import { views } from "@/lib/views";
import { visitorDays } from "@/lib/visitors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your stats · CreatorStats", robots: { index: false, follow: false } };

const DAY = 864e5;
const ago = (iso?: string) => {
  if (!iso) return "—";
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
};
const since = (list: readonly Entry[], key: "first" | "last", ms: number) =>
  list.filter(u => u[key] && Date.now() - Date.parse(u[key]!) < ms).length;

function Name({ u }: { u: Entry }) {
  const found = u.modrinth || u.curseforge;
  return found
    ? <NavLink href={profilePath(u.name, u.cf)}>{u.name}</NavLink>
    : <span className="adm-miss" title="Not on Modrinth or CurseForge">{u.name}</span>;
}

function Where({ u }: { u: Entry }) {
  if (!u.modrinth && !u.curseforge) return <span className="adm-mute">not found</span>;
  return (
    <span className="adm-where">
      {u.modrinth && <i className="mr" title="Modrinth" />}
      {u.curseforge && <i className="cf" title="CurseForge" />}
    </span>
  );
}

export default async function Admin() {
  if (!adminAllowed((await headers()).get("authorization"))) notFound();
  const list = allUsers();
  const lookups = list.reduce((n, u) => n + u.checks, 0), embeds = list.reduce((n, u) => n + u.embeds, 0);
  // Names that exist nowhere are mostly bots trying URLs like /u/api/…: counted, not listed.
  const real = list.filter(u => u.modrinth || u.curseforge), found = real.length;
  const top = [...real].sort((a, b) => (b.people ?? 0) - (a.people ?? 0) || b.checks - a.checks || b.embeds - a.embeds).slice(0, 50);
  const latest = [...real].sort((a, b) => (b.last || b.first).localeCompare(a.last || a.first)).slice(0, 20);
  const days = visitorDays(), sumDays = (n: number) => days.slice(0, n).reduce((s, [, d]) => s + d.people, 0);
  const todayPeople = days[0]?.[1].people ?? 0, maxPeople = Math.max(1, ...days.slice(0, 14).map(([, d]) => d.people));
  const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <>
      <SiteTitle />
      <p className="sub">Only you can see this page. Numbers are live; searches are saved every 5 minutes.</p>

      <div className="totals adm-totals">
        <div className="grand"><b>{fmt(todayPeople)}</b>people today</div>
        <div className="grand"><b>{fmt(sumDays(7))}</b>last 7 days</div>
        <div className="grand"><b>{fmt(sumDays(30))}</b>last 30 days</div>
      </div>
      <p className="adm-note">
        A person is counted once a day, whatever they open. Bots and link previews don&apos;t count. Over several days
        the same person counts once for each day they came.
      </p>

      {days.length > 0 && (
        <>
          <h2 className="adm-h">People per day</h2>
          <div className="adm-scroll">
            <table className="adm-table adm-days">
              <thead><tr><th scope="col">Day</th><th scope="col">People</th><th scope="col"><span className="vh">Chart</span></th><th scope="col">Pages opened</th></tr></thead>
              <tbody>
                {days.slice(0, 14).map(([d, v]) => (
                  <tr key={d}>
                    <th scope="row">{dayLabel(d)}</th>
                    <td>{fmt(v.people)}</td>
                    <td className="adm-barcell" aria-hidden="true"><i style={{ width: `${(v.people / maxPeople) * 100}%` }} /></td>
                    <td className="adm-mute">{fmt(v.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className="adm-h">Lookups</h2>
      <div className="totals adm-totals">
        <div className="grand"><b>{fmt(views())}</b>searches</div>
        <div className="grand"><b>{fmt(lookups)}</b>profile lookups</div>
        <div className="grand"><b>{fmt(embeds)}</b>Discord / X previews</div>
        <div className="grand"><b>{fmt(found)}</b>creators found</div>
      </div>
      <p className="adm-note">
        {fmt(since(list, "last", DAY))} creators looked up in the last 24 h, {fmt(since(list, "first", 7 * DAY))} new this week,{" "}
        {fmt(list.length - found)} names that don&apos;t exist (mostly bots), not listed below.
      </p>

      <h2 className="adm-h">Most viewed creators</h2>
      <div className="adm-scroll">
        <table className="adm-table">
          <thead><tr><th scope="col">Creator</th><th scope="col">People</th><th scope="col">Lookups</th><th scope="col">Previews</th><th scope="col">Downloads</th><th scope="col">On</th><th scope="col">Last seen</th></tr></thead>
          <tbody>
            {top.map(u => (
              <tr key={u.name}>
                <th scope="row"><Name u={u} /></th>
                <td>{fmt(u.people ?? 0)}</td>
                <td className="adm-mute">{fmt(u.checks)}</td>
                <td className="adm-mute">{fmt(u.embeds)}</td>
                <td>{u.modrinth || u.curseforge ? fmt(u.downloads) : "—"}</td>
                <td><Where u={u} /></td>
                <td className="adm-mute">{ago(u.last)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="adm-h">Latest</h2>
      <div className="adm-scroll">
        <table className="adm-table">
          <thead><tr><th scope="col">Creator</th><th scope="col">Last seen</th><th scope="col">First seen</th><th scope="col">Lookups</th></tr></thead>
          <tbody>
            {latest.map(u => (
              <tr key={u.name}>
                <th scope="row"><Name u={u} /></th>
                <td className="adm-mute">{ago(u.last)}</td>
                <td className="adm-mute">{ago(u.first)}</td>
                <td>{fmt(u.checks)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
