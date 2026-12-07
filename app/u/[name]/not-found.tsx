// Shown with a 404 when nobody has the name on Modrinth or CurseForge.
import NotFoundView from "@/components/NotFoundView";
import { SiteTitle, Tagline } from "@/components/SiteTitle";
import { requestedUrl, segment } from "@/lib/route";

export default async function CreatorNotFound() {
  const u = await requestedUrl();
  const name = segment(u.pathname.split("/")[2] || "").slice(0, 64);
  const cf = (u.searchParams.get("cf") || name).slice(0, 64);
  return (
    <>
      <SiteTitle />
      <Tagline />
      <NotFoundView name={name} cf={cf} />
    </>
  );
}
