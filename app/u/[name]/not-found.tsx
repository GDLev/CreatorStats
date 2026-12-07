// When proxy.ts answers a missing creator with a 404, Next.js takes the page's title from this file, not the page.
// The page itself still renders the "Can't find …" view; this only names the tab and the link preview.
import type { Metadata } from "next";
import { segment } from "@/lib/route";

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const name = segment((await params).name).slice(0, 64);
  return { title: `${name} not found · CreatorStats`, openGraph: { siteName: "CreatorStats", title: `${name} · CreatorStats` } };
}

export default function CreatorNotFound() {
  return <p className="empty">Nobody has this name on Modrinth or CurseForge.</p>;
}
