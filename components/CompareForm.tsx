"use client";
// Two names to compare, and their CurseForge names when they differ. Without JavaScript the form goes to
// /compare?a=…&b=…, which redirects; with it, it navigates in place.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type FormEvent } from "react";
import { usePendingClass } from "./NavLink";
import { comparePath } from "@/lib/paths";

type Props = { a?: string; b?: string; cfa?: string; cfb?: string };

export default function CompareForm({ a = "", b = "", cfa = "", cfb = "" }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  usePendingClass(pending);
  const second = useRef<HTMLInputElement>(null);
  const otherCf = (cfa && cfa !== a) || (cfb && cfb !== b);

  // One name given (from a profile's "Compare" link): the cursor waits in the second field.
  useEffect(() => { if (a && !b && matchMedia("(hover:hover)").matches) second.current?.focus(); }, [a, b]);

  function submit(e: FormEvent<HTMLFormElement>) {
    const f = e.currentTarget.elements as unknown as Record<"a" | "b" | "cfa" | "cfb", HTMLInputElement>;
    const [na, nb] = [f.a.value.trim(), f.b.value.trim()];
    if (!na || !nb) return;
    e.preventDefault();
    start(() => router.push(comparePath(na, f.cfa.value.trim(), nb, f.cfb.value.trim())));
  }

  return (
    <form key={`${a}|${b}|${cfa}|${cfb}`} action="/compare" method="get" onSubmit={submit} className="cmp-form">
      <input name="a" defaultValue={a} placeholder="First creator" required autoComplete="off" aria-label="First creator" />
      <span className="cmp-vs" aria-hidden="true">vs</span>
      <input ref={second} name="b" defaultValue={b} placeholder="Second creator" required autoComplete="off" aria-label="Second creator" />
      <button>Compare</button>
      <details open={!!otherCf}>
        <summary>Different names on CurseForge?</summary>
        <div className="cmp-cf">
          <input name="cfa" defaultValue={cfa !== a ? cfa : ""} placeholder="First creator on CurseForge" aria-label="First creator's CurseForge username" />
          <input name="cfb" defaultValue={cfb !== b ? cfb : ""} placeholder="Second creator on CurseForge" aria-label="Second creator's CurseForge username" />
        </div>
      </details>
    </form>
  );
}
