// Top of /docs/api, /docs/mcp and /docs/badges: the site title, an icon and title in the same place as a project header (so
// the home MCP block flies into it), and the tabs.
import NavLink from "./NavLink";
import { SiteTitle } from "./SiteTitle";
import { ApiIcon, BadgeIcon, McpIcon } from "./icons";
import { DOCS_HERO, HeroIcon, HeroTitle } from "./Hero";

const PAGES = {
  api: { title: "JSON API", tab: "JSON API", icon: <ApiIcon /> },
  mcp: { title: "Ask AI about any creator", tab: "MCP server", icon: <McpIcon /> },
  badges: { title: "Badges", tab: "Badges", icon: <BadgeIcon /> },
};

export default function DocsHeader({ active }: { active: keyof typeof PAGES }) {
  const page = PAGES[active];
  return (
    <>
      <SiteTitle />
      <div className="head dhead">
        <HeroIcon name={DOCS_HERO}><span className="ico">{page.icon}</span></HeroIcon>
        <div><HeroTitle name={DOCS_HERO}><div className="uname">{page.title}</div></HeroTitle></div>
      </div>
      <nav className="dtabs" aria-label="Docs">
        {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map(k => (
          <NavLink key={k} href={`/docs/${k}`} aria-current={k === active ? "page" : undefined}>{PAGES[k].tab}</NavLink>
        ))}
      </nav>
    </>
  );
}

export const cacheText = (hours: number) =>
  `Answers are kept in memory for ${hours === 1 ? "an hour" : `${hours} hours`}, so asking again within that time is instant and does not hit Modrinth or CurseForge. If one of them could not be reached, the answer is kept for a minute only.`;
