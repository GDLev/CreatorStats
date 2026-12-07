"use client";
// The search: a username, and a second one for CurseForge when it differs. Without JavaScript the form goes
// through /u; with it, it navigates in place.
import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { usePendingClass } from "./NavLink";

export const profilePath = (name: string, cf = "") =>
  `/u/${encodeURIComponent(name)}${cf && cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`;

type Props = { name?: string; cf?: string; onChange?: (name: string, cf: string) => void };

export default function SearchForm({ name = "", cf = "", onChange }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  usePendingClass(pending);
  const otherCf = cf && cf !== name ? cf : "";

  function submit(e: FormEvent<HTMLFormElement>) {
    const f = e.currentTarget.elements as unknown as Record<"name" | "cf", HTMLInputElement>;
    const n = f.name.value.trim(), c = f.cf.value.trim();
    if (!n) return;
    e.preventDefault();
    start(() => router.push(profilePath(n, c)));
  }

  const changed = (e: FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget.elements as unknown as Record<"name" | "cf", HTMLInputElement>;
    onChange?.(f.name.value.trim(), f.cf.value.trim());
  };

  // key: a new page with another name starts from that name, not from what was typed before.
  return (
    <form key={`${name}|${cf}`} action="/u" method="get" onSubmit={submit} onInput={changed}>
      <input name="name" defaultValue={name} placeholder="Username (Modrinth / CurseForge)" required autoComplete="off" aria-label="Username" />
      <button>Show stats</button>
      <details open={!!otherCf}>
        <summary>Different name on CurseForge?</summary>
        <input name="cf" defaultValue={otherCf} placeholder="CurseForge username (optional)" aria-label="CurseForge username" />
      </details>
    </form>
  );
}
