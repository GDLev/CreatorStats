// /u/<name>?cf=<curseforge name>: a creator's downloads and stars on Modrinth and CurseForge.
// ?animated makes the Discord embed an animated WebP.
import { cache } from "react";
import type { Metadata, Viewport } from "next";
import HeaderActions from "@/components/HeaderActions";
import NavLink from "@/components/NavLink";
import NotFoundView from "@/components/NotFoundView";
import PlatformCard from "@/components/PlatformCard";
import SearchForm from "@/components/SearchForm";
import { SiteTitle, Tagline } from "@/components/SiteTitle";
import { fmt } from "@/lib/format";
import { comparePath, profilePath } from "@/lib/paths";
import { creatorImageUrl, ogImage } from "@/lib/og";
import { displayName, stats, type Stats } from "@/lib/platforms";
import { query, queryString, segment, type SearchParams } from "@/lib/route";
import { origin } from "@/lib/site";
import { recordUser } from "@/lib/users";
import { visit } from "@/lib/visitors";
import { creatorDescription, platformsShort } from "@/lib/seo";

type Props = { params: Promise<{ name: string }>; searchParams: Promise<SearchParams> };

async function read(props: Props) {
  const name = segment((await props.params).name).slice(0, 64), sp = await props.searchParams;
  return { name, cf: (query(sp, "cf") || name).slice(0, 64), animated: "animated" in sp, sp };
}

const load = cache((name: string, cf: string) => stats(name, cf)); // once per request: metadata and page share it
// Nobody by that name on either platform, and both answered.
const missing = (s: Stats) => !s.mr.found && !s.cf.found && !s.mr.error && !s.cf.error;

export const viewport: Viewport = { themeColor: "#1bd96a" };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { name, cf, animated, sp } = await read(props);
  const s = await load(name, cf);
  if (missing(s)) return { title: `${name} not found · CreatorStats`, openGraph: { siteName: "CreatorStats", title: `${name} · CreatorStats` }, robots: { index: false } };
  const o = await origin(), shown = displayName(s, name), img = creatorImageUrl(o, shown, cf.toLowerCase() === name.toLowerCase() ? shown : cf, animated);
  const description = creatorDescription(shown, s);
  return {
    title: `${shown}: ${platformsShort(s.mr.found, s.cf.found)} downloads · CreatorStats`,
    description,
    robots: { index: false }, // only the home page goes to search engines
    openGraph: {
      siteName: "CreatorStats", type: "profile", title: `${shown} · Modrinth & CurseForge stats`, description,
      url: `${o}/u/${encodeURIComponent(name)}${queryString(sp)}`,
      images: [{ url: img, type: animated ? "image/webp" : "image/png", width: 1200, height: 630, alt: `${shown}'s Modrinth and CurseForge download and star stats` }],
    },
    twitter: { card: "summary_large_image", title: `${shown} · Modrinth & CurseForge stats`, description, images: [img] },
  };
}

export default async function Profile(props: Props) {
  const { name, cf, animated } = await read(props);
  const s = await load(name, cf);
  recordUser(name, cf, s, "page");
  await visit([name]);
  // Nobody by that name: proxy.ts sends this with a 404.
  if (missing(s)) return (
    <>
      <SiteTitle />
      <Tagline />
      <NotFoundView name={name} cf={cf} />
    </>
  );
  // Discord fetches the page first, then the image: start rendering the animation now so it's ready.
  if (animated) ogImage(name, cf, true, (await origin()).replace(/^\w+:\/\//, "")).catch(() => {});
  const avatar = s.mr.found ? s.mr.avatar : null, o = await origin();
  return (
    <>
      <SiteTitle />
      <Tagline />
      <SearchForm name={name} cf={cf} />
      <div className="head uhead">
        {avatar && <img src={avatar} alt="" />}
        <div>
          <div className="uname">{displayName(s, name)}</div>
          <div className="totals">
            <div className="grand"><b>{fmt(s.total)}</b>total downloads</div>
            {s.stars != null && <div className="grand"><b>★ {fmt(s.stars)}</b>total stars</div>}
          </div>
        </div>
        <HeaderActions
          src={`${o}/badge/${encodeURIComponent(name)}.svg${cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`}
          href={`${o}${profilePath(name, cf)}`}
          editor={`/docs/badges?name=${encodeURIComponent(name)}${cf !== name ? `&cf=${encodeURIComponent(cf)}` : ""}`}
          compare={comparePath(name, cf)}
        />
      </div>
      <div className="grid">
        <PlatformCard platform="mr" d={s.mr} />
        <PlatformCard platform="cf" d={s.cf} />
      </div>
    </>
  );
}
