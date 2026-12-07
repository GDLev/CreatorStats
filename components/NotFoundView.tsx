"use client";
// Profile page when nobody has that name on Modrinth or CurseForge. The search keeps the name, selected, so
// typing replaces it; the button opens the CurseForge field for creators who use another name there.
import { useEffect } from "react";
import SearchForm from "./SearchForm";
import { SearchIcon } from "./icons";

const form = () => document.querySelector<HTMLFormElement>('form[action="/u"]');

export default function NotFoundView({ name, cf }: { name: string; cf: string }) {
  const other = !!cf && cf.toLowerCase() !== name.toLowerCase();

  useEffect(() => {
    const i = form()?.elements.namedItem("name") as HTMLInputElement | null;
    if (i && matchMedia("(hover:hover)").matches) { i.focus(); i.select(); } // not on phones: no keyboard popping up
  }, [name, cf]);

  const useCf = () => {
    const f = form(); if (!f) return;
    f.querySelector("details").open = true;
    (f.elements.namedItem("cf") as HTMLInputElement).focus();
  };

  return (
    <>
      <SearchForm name={name} cf={cf} />
      <section className="nf" aria-live="polite">
        <span className="nf-ico"><SearchIcon /></span>
        <h2>Can&apos;t find {name}</h2>
        <p>
          {other ? `Nobody is called ${name} on Modrinth or ${cf} on CurseForge.` : "Nobody has this name on Modrinth or CurseForge."}{" "}
          Check the spelling and try again.
        </p>
        {!other && <button type="button" className="nf-cf" onClick={useCf}>Use a different name on CurseForge</button>}
      </section>
    </>
  );
}
