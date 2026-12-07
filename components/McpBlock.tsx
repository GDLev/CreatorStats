"use client";
// Home page: the MCP server. A provider picker sets the line to copy; the chat shows a real answer for the
// creator typed in the search (see HomeHero).
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import NavLink from "./NavLink";
import CodeBlock from "./CodeBlock";
import { CheckIcon, McpIcon } from "./icons";
import { DOCS_HERO, HeroIcon, HeroTitle } from "./Hero";
import { PROVIDERS } from "@/lib/providers";
import type { Preview } from "@/lib/example";

const STORE = "cs-provider";

function Answer({ d, name }: { d: Preview; name: string }) {
  if (d.status === 404) return <p>I can&apos;t find {name}.</p>;
  if (d.status !== 200) return <p>Try again in a minute.</p>;
  return <p>{name} has <b>{Number(d.body.total_downloads || 0).toLocaleString("en-US")}</b> downloads.</p>;
}

export default function McpBlock({ origin, shown, busy }: { origin: string; shown: { d: Preview; name: string }; busy: boolean }) {
  const url = `${origin}/mcp`;
  const [id, setId] = useState(PROVIDERS[0].id);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null);
  const p = PROVIDERS.find(x => x.id === id) || PROVIDERS[0];

  useEffect(() => { try { const s = localStorage.getItem(STORE); if (s && PROVIDERS.some(x => x.id === s)) setId(s); } catch {} }, []);

  // Focus moves only for keyboard use (a mouse click has detail > 0), so clicks never leave a focus ring.
  const close = (kb: boolean) => { setOpen(false); if (kb) btn.current?.focus(); };
  const openList = (kb: boolean) => {
    setOpen(true);
    if (kb) requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());
  };

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(false); };
    document.addEventListener("pointerdown", out);
    return () => document.removeEventListener("pointerdown", out);
  }, [open]);

  const pick = (e: MouseEvent<HTMLButtonElement>, next: string) => {
    setId(next);
    try { localStorage.setItem(STORE, next); } catch {}
    close(e.detail === 0);
  };

  const keys = (e: KeyboardEvent) => {
    const bs = [...list.current.querySelectorAll("button")], i = bs.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bs[(i + (e.key === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus(); }
  };

  return (
    <section className={busy ? "mcp busy" : "mcp"} aria-labelledby="mcp-h">
      <div className="mcp-text">
        <HeroIcon name={DOCS_HERO}><span className="ico"><McpIcon /></span></HeroIcon>
        <HeroTitle name={DOCS_HERO}><h2 id="mcp-h">Ask AI about any creator</h2></HeroTitle>
        <p>{p.say}</p>
        <div className="prov" ref={wrap} onBlur={e => { if (open && !wrap.current.contains(e.relatedTarget as Node)) setOpen(false); }}>
          <span>{p.name}</span>
          <button type="button" className="prov-btn" ref={btn} aria-expanded={open} aria-controls="prov-list"
            onClick={e => (open ? close(e.detail === 0) : openList(e.detail === 0))}>Change provider</button>
          <div className={open ? "prov-list open" : "prov-list"} id="prov-list" role="group" aria-label="Provider" inert={!open} ref={list} onKeyDown={keys}>
            {PROVIDERS.map(x => (
              <button type="button" key={x.id} aria-pressed={x.id === p.id} onClick={e => pick(e, x.id)}>{x.name}<CheckIcon /></button>
            ))}
          </div>
        </div>
        <CodeBlock code={p.text(url)} />
        <NavLink className="doclink" href="/docs/mcp">How to set it up</NavLink>
      </div>
      <div className="chat" aria-live="polite">
        <p className="q">How many downloads does <span>{shown.name}</span> have?</p>
        <div className="a"><Answer d={shown.d} name={shown.name} /></div>
      </div>
    </section>
  );
}
