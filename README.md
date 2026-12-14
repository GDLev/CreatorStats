<div align="center">

<img src="public/icon.svg" alt="CreatorStats logo" width="96" height="96">

# CreatorStats

**Modrinth + CurseForge downloads for any Minecraft creator, in one place.**

[![Website](https://img.shields.io/badge/website-creatorstats.gdlev.dev-1bd96a?style=flat-square)](https://creatorstats.gdlev.dev)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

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

- `app/`: pages and routes, one folder per URL (`u/` profiles, `p/` projects, `compare/`, `docs/`, `api/`, `mcp/`, `og/` card images, `badge/`). Styles are in `app/styles/`.
- `components/`: the pieces pages are built from (search form, cards, buttons, badge editor).
- `lib/`: Modrinth and CurseForge lookups (`platforms.ts`), caching, rate limits, the API and MCP answers, card images.
- `data/`: the users log, search counter and daily visitor totals. Everything else is kept in memory.

## License

CreatorStats is licensed under the [GNU AGPL-3.0](LICENSE), with one additional term under section 7(b)
(see [NOTICE](NOTICE)): every copy that is run as a website must keep a visible "made with ❤️ by GDLev"
attribution with a link to [gdlev.dev](https://gdlev.dev).
