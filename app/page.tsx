import type { Metadata, Viewport } from "next";
import HomeHero from "@/components/HomeHero";
import { GitHubIcon } from "@/components/icons";
import { peekCreator } from "@/lib/api";
import { EXAMPLE_USER, FALLBACK } from "@/lib/example";
import { origin } from "@/lib/site";
import { HOME } from "@/lib/seo";
import { homeImageUrl } from "@/lib/og";

export async function generateMetadata(): Promise<Metadata> {
  const o = await origin(), img = homeImageUrl(o);
  return {
    title: HOME.title,
    description: HOME.description,
    openGraph: {
      siteName: "CreatorStats", type: "website", title: "CreatorStats", description: HOME.description, url: `${o}/`,
      images: [{ url: img, type: "image/png", width: 1200, height: 630, alt: "CreatorStats: Modrinth and CurseForge download stats for any creator" }],
    },
    twitter: { card: "summary_large_image", title: "CreatorStats", description: HOME.description, images: [img] },
  };
}
export const viewport: Viewport = { themeColor: "#1bd96a" };

export default async function Home() {
  const ex = peekCreator(EXAMPLE_USER); // the cached answer, or the fallback numbers while it loads
  return (
    <>
      <a className="repo" href="https://github.com/GDLev/CreatorStats" target="_blank" rel="noopener"><GitHubIcon />Source code</a>
      <h1>CreatorStats</h1>
      <p className="sub">Enter a username to see Modrinth and CurseForge downloads and top projects</p>
      <HomeHero origin={await origin()} example={ex ? { status: ex.status, body: { total_downloads: ex.body.total_downloads } } : FALLBACK} />
    </>
  );
}
