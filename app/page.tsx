import type { Metadata, Viewport } from "next";
import HomeHero from "@/components/HomeHero";
import { peekCreator } from "@/lib/api";
import { EXAMPLE_USER, FALLBACK } from "@/lib/example";
import { origin } from "@/lib/site";
import { visit } from "@/lib/visitors";

export const metadata: Metadata = {
  title: "CreatorStats",
  openGraph: { siteName: "CreatorStats", title: "CreatorStats", description: "Modrinth + CurseForge download stats for any creator." },
};
export const viewport: Viewport = { themeColor: "#1bd96a" };

export default async function Home() {
  await visit();
  const ex = peekCreator(EXAMPLE_USER); // the cached answer, or the fallback numbers while it loads
  return (
    <>
      <h1>CreatorStats</h1>
      <p className="sub">Enter a username to see Modrinth and CurseForge downloads and top projects.</p>
      <HomeHero origin={await origin()} example={ex ? { status: ex.status, body: { total_downloads: ex.body.total_downloads } } : FALLBACK} />
    </>
  );
}
