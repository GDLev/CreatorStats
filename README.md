<div align="center">

<img src="public/icon.svg" alt="CreatorStats logo" width="96" height="96">

# CreatorStats

**See how many times your Minecraft mods were downloaded, on Modrinth and CurseForge together.**

[![Open CreatorStats](https://img.shields.io/badge/Open-creatorstats.gdlev.dev-1bd96a?style=for-the-badge)](https://creatorstats.gdlev.dev)

</div>

## Why

If you publish mods, modpacks or resource packs, you probably put them on both Modrinth and CurseForge. Each site
only shows its own numbers, so you never see your real total. CreatorStats looks you up on both sites, adds
everything together and shows it on one page.

## How to use it

1. Go to [creatorstats.gdlev.dev](https://creatorstats.gdlev.dev).
2. Type your Modrinth or CurseForge username and press **Show stats**.
   If your CurseForge name is different, open **Different name on CurseForge?** and type it there.
3. You get your total downloads and stars, how they split between the two sites, and your most downloaded projects.
   Click a project to see the downloads of its latest versions.

No account and no sign-up. The numbers come from Modrinth and CurseForge and refresh every hour.
Only projects you own are counted, not ones you only helped with.

## What else you can do

- **Compare with a friend.** Press **Compare** on a profile to put two creators side by side.
- **Show your downloads in your README.** Press **Badge** and **Copy for README**, then paste it on GitHub or Modrinth.
  The [badge editor](https://creatorstats.gdlev.dev/docs/badges) lets you pick the style and what it shows.
- **Share your profile.** Press **Copy link** and paste it on Discord or X: it shows a card with your numbers.
- **Ask an AI about your stats.** Add CreatorStats to Claude, ChatGPT, Cursor or another AI app, then just ask
  "how many downloads does GDLev have?". [How to set it up](https://creatorstats.gdlev.dev/docs/mcp).
- **Use the numbers in your own site or bot** with the free [JSON API](https://creatorstats.gdlev.dev/docs/api).

## For developers

CreatorStats is a Next.js 16 app written in TypeScript. Everything below is about running and changing it.

### Run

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

### Where things are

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
