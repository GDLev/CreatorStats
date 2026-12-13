<div align="center">

<img src="public/icon.svg" alt="CreatorStats logo" width="96" height="96">

# CreatorStats

**Modrinth + CurseForge downloads for any Minecraft creator, in one place.**

[![Website](https://img.shields.io/badge/website-creatorstats.gdlev.dev-1bd96a?style=flat-square)](https://creatorstats.gdlev.dev)
[![GDLev downloads](https://creatorstats.gdlev.dev/badge/GDLev.svg?style=flat-square&label=GDLev%20downloads)](https://creatorstats.gdlev.dev/u/GDLev)
[![JSON API](https://img.shields.io/badge/JSON%20API-free-3b5bdb?style=flat-square)](https://creatorstats.gdlev.dev/docs/api)
[![MCP server](https://img.shields.io/badge/MCP-server-f16436?style=flat-square)](https://creatorstats.gdlev.dev/docs/mcp)
<br>
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520.9-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)

</div>

## What it is

Minecraft mods, modpacks and resource packs are usually published on both Modrinth and CurseForge, and each site
only counts its own downloads. CreatorStats looks a creator up on both, adds the numbers together and shows them
on one page: total downloads and stars, the split between the two sites, and each creator's top projects. Only
projects the creator owns are counted, not ones they merely contribute to.

What you can do with it:

- **Look up a creator** at `/u/<name>`, with a different CurseForge name if theirs differs (`?cf=`).
- **Open a project** at `/p/mr/<slug>` or `/p/cf/<id>` to see downloads for its latest versions on both sites.
- **Compare two creators** side by side at `/compare/<a>/<b>`.
- **Add a downloads badge** to a GitHub README, made in the [badge editor](https://creatorstats.gdlev.dev/docs/badges).
- **Share a link**: Discord and X show a card with the numbers, for profiles, projects and comparisons.
- **Use the data elsewhere** through the free [JSON API](https://creatorstats.gdlev.dev/docs/api), or ask an AI
  assistant (Claude, ChatGPT, Cursor and other MCP clients) through the [MCP server](https://creatorstats.gdlev.dev/docs/mcp).

Numbers come straight from the Modrinth and CurseForge APIs and are cached for an hour. No account is needed.

## Run

```bash
npm install
npm run dev      # http://localhost:3000, reloads on save
npm run build && npm start   # production, on PORT from .env (default 3000)
```

Settings go in `.env` (read by Next.js):

- `PORT`: the port `npm start` listens on.
- `CF_API_KEY`: CurseForge API key from console.curseforge.com. Without it, CurseForge star counts are missing.
  Next.js reads `$` in `.env` as a variable, so write every `$` in the key as `\$`.
- `RATE_API`, `RATE_MCP`: requests a minute per client for the API and MCP server (default 60).
- `USERS_FILE`: where to keep the checked-users log (default `data/users.json`).
- `VISITORS_FILE`: where to keep the daily count of unique people (default `data/visitors.json`).
- `ADMIN_USER`, `ADMIN_PASSWORD_HASH`: the login for the owner's stats page `/admin`. Set them with
  `sh scripts/admin-login.sh dev|prod`, which asks for the password and stores only its hash. Without them the page doesn't exist.

## Where things are

| To change… | Edit |
| --- | --- |
| Home page text | `app/page.tsx` |
| MCP block, provider picker, chat preview | `components/McpBlock.tsx`, `components/HomeHero.tsx`, `lib/providers.ts` |
| Search form | `components/SearchForm.tsx` |
| Profile page `/u/<name>` | `app/u/[name]/page.tsx`, `components/PlatformCard.tsx` |
| Creator not found | `components/NotFoundView.tsx` |
| Project page `/p/<mr or cf>/<id>` | `app/p/[platform]/[ref]/page.tsx`, `components/VersionCard.tsx` |
| Compare page `/compare/<a>/<b>` | `app/compare/[[...names]]/page.tsx`, `components/CompareForm.tsx` |
| Copy link, Compare and Badge buttons | `components/HeaderActions.tsx`, `components/CopyButton.tsx` |
| Docs | `app/docs/api/page.tsx`, `app/docs/mcp/page.tsx`, `app/docs/badges/page.tsx`, `components/DocsHeader.tsx` |
| README badges and their editor | `app/badge/`, `lib/badge.ts`, `components/BadgeEditor.tsx` |
| Page titles and descriptions | `lib/seo.ts` and each page's `generateMetadata` |
| Owner's stats page `/admin` | `app/admin/page.tsx`, `lib/admin.ts`, `lib/visitors.ts` |
| Colours, spacing, fonts | `app/styles/*.css` (`base.css` has the colour variables) |
| Page-to-page animations | `app/styles/transitions.css`, `components/Hero.tsx` |
| Background shapes | `components/Background.tsx` |
| Modrinth / CurseForge lookups | `lib/platforms.ts` |
| JSON API answers and their one-hour cache | `lib/api.ts`, `app/api/v1/[[...path]]/route.ts` |
| MCP tools | `lib/mcp.ts`, `app/mcp/route.ts` |
| Rate limits | `lib/rate-limit.ts` |
| Discord / X card images | `lib/og-card.js`, `lib/og.ts`, `app/og/`, `app/banner.png/` (home page) |
| sitemap.xml, robots.txt | `app/sitemap.ts`, `app/robots.ts` |

Everything kept between requests (caches, rate limits, the users log, today's visitor count) lives in memory in
one process; `data/` holds the users log, the search counter and the daily visitor totals.
