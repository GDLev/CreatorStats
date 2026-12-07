// Profile page: one platform's column. Totals, then the top projects; each links to its version stats.
import { fmt } from "@/lib/format";
import { LABEL, TOP_N, type CreatorSide, type Platform } from "@/lib/platforms";
import { ChartIcon, PlatformIcon } from "./icons";
import { HeroIcon, HeroTitle, projectHero } from "./Hero";
import NavLink from "./NavLink";
import ScrollList from "./ScrollList";

export default function PlatformCard({ platform, d }: { platform: Platform; d: CreatorSide }) {
  const label = LABEL[platform];
  if (!d.found) return (
    <section className={`card ${platform}`}>
      <h2><PlatformIcon platform={platform} />{label}</h2>
      <p className="empty">{d.error ? `Couldn't reach ${label} right now.` : "No user found."}</p>
    </section>
  );
  return (
    <section className={`card ${platform}`}>
      <h2><a href={d.profile} target="_blank" rel="noopener" style={{ textDecoration: "none" }}><PlatformIcon platform={platform} />{label}</a></h2>
      <p className="big">{fmt(d.total)}</p>
      <div className="meta">
        downloads across {d.count} project{d.count === 1 ? "" : "s"}{d.partial ? " (some unavailable)" : ""} · ★ {fmt(d.stars)} {d.starLabel}
      </div>
      {d.top.length ? (
        <ScrollList label={`Top ${label} projects`} more={d.count > TOP_N ? `${d.top.length} of ${d.count} projects` : null}>
          {d.top.map(p => (
            <li key={p.ref}>
              <HeroIcon name={projectHero(platform, p.ref)}>{p.icon ? <img src={p.icon} alt="" loading="lazy" /> : <img alt="" />}</HeroIcon>
              <div className="n">
                <HeroTitle name={projectHero(platform, p.ref)}><a className="t" href={p.url} target="_blank" rel="noopener">{p.name}</a></HeroTitle>
                <span className="s">{fmt(p.downloads)} downloads · ★ {fmt(p.stars)} {d.starLabel}</span>
              </div>
              <NavLink className="pl" href={p.pageQ || p.page} title="Version stats" aria-label={`Version stats for ${p.name}`}><ChartIcon /></NavLink>
            </li>
          ))}
        </ScrollList>
      ) : <p className="empty">No projects yet.</p>}
    </section>
  );
}
