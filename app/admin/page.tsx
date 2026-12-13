// The owner's stats page: unique people per day (data/visitors.json), nothing else.
// proxy.ts asks for the login; the page checks it again and is never cached or indexed.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { SiteTitle } from "@/components/SiteTitle";
import { adminAllowed } from "@/lib/admin";
import { fmt } from "@/lib/format";
import { visitorDays } from "@/lib/visitors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your stats · CreatorStats", robots: { index: false, follow: false } };

const SHOWN = 30;

export default async function Admin() {
  if (!adminAllowed((await headers()).get("authorization"))) notFound();
  const days = visitorDays().slice(0, SHOWN);
  const today = days[0]?.[1].people ?? 0, max = Math.max(1, ...days.map(([, d]) => d.people));
  const label = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <>
      <SiteTitle />
      <p className="sub">Only you can see this page.</p>

      <div className="totals adm-totals">
        <div className="grand"><b>{fmt(today)}</b>people today</div>
      </div>
      <p className="adm-note">Each person is counted once a day. Bots and link previews don&apos;t count.</p>

      {days.length > 0 && (
        <>
          <h2 className="adm-h">People per day</h2>
          <div className="adm-scroll">
            <table className="adm-table adm-days">
              <thead><tr><th scope="col">Day</th><th scope="col">People</th><th scope="col"><span className="vh">Chart</span></th></tr></thead>
              <tbody>
                {days.map(([d, v]) => (
                  <tr key={d}>
                    <th scope="row">{label(d)}</th>
                    <td>{fmt(v.people)}</td>
                    <td className="adm-barcell" aria-hidden="true"><i style={{ width: `${(v.people / max) * 100}%` }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
