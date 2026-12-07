// Shown with a 404 when the platform has no such project.
import NavLink from "@/components/NavLink";
import { LABEL, type Platform } from "@/lib/platforms";
import { requestedUrl, segment } from "@/lib/route";

export default async function ProjectNotFound() {
  const [, , platform, ref = ""] = (await requestedUrl()).pathname.split("/");
  const label = LABEL[platform as Platform];
  return (
    <>
      <p className="crumb"><NavLink href="/">← CreatorStats</NavLink></p>
      <p className="empty">{label ? `No ${label} project “${segment(ref).slice(0, 80)}”.` : "No such project."}</p>
    </>
  );
}
