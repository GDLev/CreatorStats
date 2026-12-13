"use client";
// Header actions on profile and project pages: a "Badge" button whose popover holds the README badge, a copy
// button and a link to the editor, a button that copies the page's address, and (on profiles) a link to compare
// this creator with another.
import { useEffect, useRef, useState } from "react";
import CopyButton from "./CopyButton";
import NavLink from "./NavLink";
import { BadgeIcon, CompareIcon, LinkIcon } from "./icons";

export default function HeaderActions({ src, href, editor, compare }: { src: string; href: string; editor: string; compare?: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="hacts">
      <CopyButton className="hact" text={href} label={<><LinkIcon />Copy link</>} />
      {compare && <NavLink className="hact" href={compare}><CompareIcon />Compare</NavLink>}
      <div className="hpop" ref={wrap}>
        <button type="button" className="hact" ref={btn} aria-expanded={open} aria-controls="badge-pop" onClick={() => setOpen(o => !o)}>
          <BadgeIcon />Badge
        </button>
        <div className={open ? "pop open" : "pop"} id="badge-pop" role="dialog" aria-label="README badge" inert={!open}>
          <img src={src} alt="Downloads badge" height={20} />
          <CopyButton className="pop-copy" text={`[![Downloads](${src})](${href})`} label="Copy for README" />
          <NavLink className="pop-edit" href={editor}>Customize</NavLink>
        </div>
      </div>
    </div>
  );
}
