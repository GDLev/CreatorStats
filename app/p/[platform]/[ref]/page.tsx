// /p/mr/<slug or id>, /p/cf/<numeric id>: one project on both platforms, with downloads for its latest versions.
// ?mr=… / ?cf=… names the same project on the other platform ("none" skips it); otherwise it is found by name.
// ?from=…&fcf=… is the profile the page was opened from, for the back link. ?animated: animated Discord embed.
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata, Viewport } from "next";
import HeaderActions from "@/components/HeaderActions";
import NavLink from "@/components/NavLink";
import VersionCard from "@/components/VersionCard";
import { HeroIcon, HeroTitle, projectHero } from "@/components/Hero";
import { fmt } from "@/lib/format";
import { ogProjectImage, projectImageUrl } from "@/lib/og";
import { LABEL, OTHER, projectPair, type Pair, type Platform } from "@/lib/platforms";
import { query, queryString, segment, type SearchParams } from "@/lib/route";
import { origin } from "@/lib/site";
import { profilePath } from "@/lib/paths";
import { visit } from "@/lib/visitors";
import { platformsShort, projectDescription } from "@/lib/seo";

type Props = { params: Promise<{ platform: string; ref: string }>; searchParams: Promise<SearchParams> };

async function read(props: Props) {
  const { platform, ref } = await props.params, sp = await props.searchParams;
  if (platform !== "mr" && platform !== "cf") notFound();
  const pl = platform as Platform, other = OTHER[pl];
  const twin = query(sp, other);
  return {
    pl, ref: segment(ref).slice(0, 80), sp, animated: "animated" in sp,
    otherRef: twin != null ? twin.slice(0, 80) || "none" : undefined,
    back: query(sp, "from") ? { name: query(sp, "from").slice(0, 64), cf: (query(sp, "fcf") || "").slice(0, 64) } : null,
  };
}

const load = cache((pl: Platform, ref: string, otherRef: string | undefined): Promise<Pair> =>
  projectPair(pl, ref, otherRef).catch(e => ({ [pl]: { found: false, error: e.message }, [OTHER[pl]]: { found: false } }) as Pair));

export const viewport: Viewport = { themeColor: "#1bd96a" };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { pl, ref, otherRef, animated, sp } = await read(props);
  const pair = await load(pl, ref, otherRef), p = pair[pl];
  if (!p.found) return { title: "Project not found · CreatorStats", robots: { index: false } };
  const main = pair.mr.found ? pair.mr : p, o = await origin(), img = projectImageUrl(o, pl, pair, animated);
  const description = projectDescription(pair, main.name);
  return {
    title: `${main.name}: ${platformsShort(pair.mr.found, pair.cf.found)} downloads · CreatorStats`,
    description,
    robots: { index: false }, // only the home page goes to search engines
    openGraph: {
      siteName: "CreatorStats", type: "website", title: `${main.name} · Modrinth & CurseForge version stats`, description,
      url: `${o}/p/${pl}/${encodeURIComponent(ref)}${queryString(sp)}`,
      images: [{ url: img, type: animated ? "image/webp" : "image/png", width: 1200, height: 630, alt: `${main.name}: Modrinth and CurseForge downloads for the latest versions` }],
    },
    twitter: { card: "summary_large_image", title: `${main.name} · Modrinth & CurseForge version stats`, description, images: [img] },
  };
}

export default async function ProjectPage(props: Props) {
  await visit();
  const { pl, ref, otherRef, animated, back } = await read(props);
  const pair = await load(pl, ref, otherRef), p = pair[pl];
  // No such project: proxy.ts sends this with a 404.
  if (!p.found && !p.error) return (
    <>
      <p className="crumb"><NavLink href="/">← CreatorStats</NavLink></p>
      <p className="empty">{`No ${LABEL[pl]} project “${ref}”.`}</p>
    </>
  );
  if (!p.found) return (
    <>
      <p className="crumb"><NavLink href="/">← CreatorStats</NavLink></p>
      <p className="empty">Couldn&apos;t reach {LABEL[pl]} right now.</p>
    </>
  );
  // Discord fetches the page first, then the image: start rendering the animation now so it's ready.
  if (animated) {
    const o = pair[OTHER[pl]];
    ogProjectImage(pl, p.id, o.found ? o.id : "none", true, (await origin()).replace(/^\w+:\/\//, "")).catch(() => {});
  }

  const { mr, cf } = pair, main = mr.found ? mr : p;
  const found = [mr, cf].filter(x => x.found);
  const total = found.reduce((s, x) => s + ((x.found && x.downloads) || 0), 0);
  const starred = found.filter(x => x.found && x.stars != null);
  const author = main.author || (mr.found ? (cf.found ? cf.author : null) : null);
  // Back to the profile this page was opened from; otherwise to the project author.
  const backHref = back ? profilePath(back.name, back.cf) : author && `/u/${encodeURIComponent(author)}`;
  const hero = projectHero(pl, ref);
  const twin = pair[OTHER[pl]], twinQ = twin.found ? `?${OTHER[pl]}=${encodeURIComponent(twin.id)}` : "", o = await origin();
  const badgeSrc = `${o}/badge/p/${pl}/${encodeURIComponent(p.id)}.svg${twinQ}`, pageHref = `${o}/p/${pl}/${encodeURIComponent(p.id)}${twinQ}`;

  return (
    <>
      <p className="crumb">{backHref ? <NavLink href={backHref}>← {back ? back.name : author}</NavLink> : <NavLink href="/">← CreatorStats</NavLink>}</p>
      <div className="head phead">
        <HeroIcon name={hero}>{main.icon ? <img src={main.icon} alt="" /> : <img alt="" />}</HeroIcon>
        <div>
          <HeroTitle name={hero}><div className="uname">{main.name}</div></HeroTitle>
          <div className="totals">
            <div className="grand"><b>{fmt(total)}</b>total downloads</div>
            {starred.length > 0 && <div className="grand"><b>★ {fmt(starred.reduce((s, x) => s + ((x.found && x.stars) || 0), 0))}</b>total stars</div>}
          </div>
        </div>
        <HeaderActions src={badgeSrc} href={pageHref} editor={`/docs/badges?project=${pl}/${encodeURIComponent(p.id)}${twin.found ? `&twin=${encodeURIComponent(twin.id)}` : ""}`} />
      </div>
      {main.summary && <p className="sub psum">{main.summary}</p>}
      <div className="grid">
        <VersionCard platform="mr" p={mr} />
        <VersionCard platform="cf" p={cf} />
      </div>
    </>
  );
}
