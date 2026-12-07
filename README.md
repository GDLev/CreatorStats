# CreatorStats

Modrinth + CurseForge download stats for a creator, with Discord embeds, a JSON API and an MCP server.
Built with Next.js (App Router) and React.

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

## Where things are

| To change… | Edit |
| --- | --- |
| Home page text | `app/page.tsx` |
| MCP block, provider picker, chat preview | `components/McpBlock.tsx`, `components/HomeHero.tsx`, `lib/providers.ts` |
| Search form | `components/SearchForm.tsx` |
| Profile page `/u/<name>` | `app/u/[name]/page.tsx`, `components/PlatformCard.tsx` |
| Creator not found | `components/NotFoundView.tsx` |
| Project page `/p/<mr or cf>/<id>` | `app/p/[platform]/[ref]/page.tsx`, `components/VersionCard.tsx` |
| Docs | `app/docs/api/page.tsx`, `app/docs/mcp/page.tsx`, `components/DocsHeader.tsx` |
| Colours, spacing, fonts | `app/styles/*.css` (`base.css` has the colour variables) |
| Page-to-page animations | `app/styles/transitions.css`, `components/Hero.tsx` |
| Background shapes | `components/Background.tsx` |
| Modrinth / CurseForge lookups | `lib/platforms.ts` |
| JSON API answers and their one-hour cache | `lib/api.ts`, `app/api/v1/[[...path]]/route.ts` |
| MCP tools | `lib/mcp.ts`, `app/mcp/route.ts` |
| Rate limits | `lib/rate-limit.ts` |
| Discord / OpenGraph card image | `lib/og-card.js`, `lib/og.ts`, `app/og/` |

Everything kept between requests (caches, rate limits, the users log) lives in memory in one process;
`data/` holds the users log and the search counter.
