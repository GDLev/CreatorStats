// Project page: one platform's column. Total downloads, then the latest versions (files) with a bar each.
import { fmt, fmtDate } from "@/lib/format";
import { LABEL, type Platform, type ProjectSide } from "@/lib/platforms";
import { PlatformIcon } from "./icons";

export default function VersionCard({ platform, p }: { platform: Platform; p: ProjectSide }) {
  const label = LABEL[platform], what = platform === "mr" ? "versions" : "files";
  if (!p.found) return (
    <section className={`card ${platform}`}>
      <h2><PlatformIcon platform={platform} />{label}</h2>
      <p className="empty">{p.error ? `Couldn't reach ${label} right now.` : `Not on ${label}.`}</p>
    </section>
  );
  const max = Math.max(1, ...p.versions.map(v => v.downloads || 0));
  return (
    <section className={`card ${platform}`}>
      <h2><a href={p.url} target="_blank" rel="noopener" style={{ textDecoration: "none" }}><PlatformIcon platform={platform} />{label}</a></h2>
      <p className="big">{fmt(p.downloads)}</p>
      <div className="meta">downloads across {fmt(p.versionCount)} {what}{p.stars != null ? ` · ★ ${fmt(p.stars)} ${p.starLabel}` : ""}</div>
      {p.versions.length ? (
        <>
          <ol className="vers">
            {p.versions.map((v, i) => (
              <li className="ver" key={i}>
                <div className="n">
                  <a className="t" href={v.url || p.url} target="_blank" rel="noopener">{v.name}</a>
                  <span className="s">
                    {fmtDate(v.date)}{v.mc ? ` · ${v.mc}` : ""}{v.loaders.length ? ` · ${v.loaders.join(", ")}` : ""}
                    {v.type && v.type !== "release" && <> · <span className="tag">{v.type}</span></>}
                  </span>
                  <span className="vbar"><i style={{ width: `${((v.downloads || 0) / max * 100).toFixed(1)}%` }} /></span>
                </div>
                <b className="vd">{fmt(v.downloads)}</b>
              </li>
            ))}
          </ol>
          {p.versionCount > p.versions.length && <p className="more">latest {p.versions.length} of {fmt(p.versionCount)} {what}</p>}
        </>
      ) : <p className="empty">No {what} published yet.</p>}
    </section>
  );
}
