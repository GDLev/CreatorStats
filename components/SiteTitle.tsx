// "CreatorStats" at the top of every page, and the line under it on search pages.
import NavLink from "./NavLink";

export function SiteTitle() {
  return <h1><NavLink href="/" style={{ textDecoration: "none" }}>CreatorStats</NavLink></h1>;
}

export const Tagline = () => <p className="sub">Modrinth + CurseForge downloads for a creator.</p>;
