"use client";
// Home page below the title: the search, the MCP block and a quiet line for developers. Typing a username
// (and pausing) loads that creator into the MCP chat; the lookup is marked as a preview so it is not counted
// in users.json.
import { useRef, useState } from "react";
import SearchForm from "./SearchForm";
import McpBlock from "./McpBlock";
import NavLink from "./NavLink";
import { NO_HERO } from "./Hero";
import { EXAMPLE_USER, type Preview } from "@/lib/example";

export default function HomeHero({ origin, example }: { origin: string; example: Preview }) {
  const initial = { d: example, name: EXAMPLE_USER };
  const [shown, setShown] = useState(initial);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(null), ac = useRef<AbortController>(null);

  function changed(name: string, cf: string) {
    clearTimeout(timer.current); ac.current?.abort();
    if (name.length < 2) { setBusy(false); setShown(initial); return; }
    setShown(s => ({ ...s, name }));
    setBusy(true);
    timer.current = setTimeout(async () => {
      const my = (ac.current = new AbortController());
      try {
        const r = await fetch(`/api/v1/creator/${encodeURIComponent(name)}${cf && cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`,
          { headers: { "X-Preview": "1" }, signal: my.signal });
        const body = await r.json();
        setShown({ d: { status: r.status, body }, name: (r.ok && body.username) || name }); // as spelled on Modrinth/CurseForge
      } catch (e) {
        if (e.name !== "AbortError") setShown({ d: { status: 502, body: {} }, name });
      } finally {
        if (ac.current === my) setBusy(false);
      }
    }, 600);
  }

  return (
    <>
      <SearchForm onChange={changed} />
      <McpBlock origin={origin} shown={shown} busy={busy} />
      <p className="devnote">Are you a dev? <NavLink href="/docs/api" transitionTypes={[NO_HERO]}>See the API docs here</NavLink></p>
    </>
  );
}
