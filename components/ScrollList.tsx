"use client";
// Scrolling list of projects with the same custom scrollbar in every browser. The native scrollbar is hidden
// (Firefox on Windows can't be restyled) and replaced by a pill you can drag or click beside; soft fades mark
// edges that still have content. The pill shows briefly while scrolling.
import { useEffect, useRef, type ReactNode } from "react";

export default function ScrollList({ label, more, children }: { label: string; more?: string | null; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), thumb = useRef<HTMLElement>(null);

  useEffect(() => {
    const w = wrap.current, l = list.current, sb = bar.current, th = thumb.current;
    let hideT: ReturnType<typeof setTimeout>, drag: { y: number; top: number; ratio: number } | null = null;
    const max = () => l.scrollHeight - l.clientHeight;
    const update = () => {
      const m = max(); sb.hidden = m <= 1;
      l.classList.toggle("fade-top", l.scrollTop > 2); l.classList.toggle("fade-bottom", l.scrollTop < m - 2);
      if (m <= 1) return;
      const track = sb.clientHeight, h = Math.max(28, track * l.clientHeight / l.scrollHeight);
      th.style.height = h + "px"; th.style.transform = `translateY(${(l.scrollTop / m) * (track - h)}px)`;
    };
    const scroll = () => { update(); w.classList.add("scrolling"); clearTimeout(hideT); hideT = setTimeout(() => w.classList.remove("scrolling"), 700); };
    const down = (e: PointerEvent) => {
      e.preventDefault(); sb.setPointerCapture(e.pointerId); sb.classList.add("drag");
      const r = sb.getBoundingClientRect(), h = th.offsetHeight;
      if (e.target !== th) l.scrollTop = ((e.clientY - r.top - h / 2) / (r.height - h)) * max(); // click on the track: jump there
      drag = { y: e.clientY, top: l.scrollTop, ratio: max() / (r.height - h) };
    };
    const move = (e: PointerEvent) => { if (drag) l.scrollTop = drag.top + (e.clientY - drag.y) * drag.ratio; };
    const end = () => { drag = null; sb.classList.remove("drag"); };
    l.addEventListener("scroll", scroll, { passive: true });
    sb.addEventListener("pointerdown", down); sb.addEventListener("pointermove", move);
    sb.addEventListener("pointerup", end); sb.addEventListener("pointercancel", end);
    addEventListener("resize", update);
    update();
    return () => {
      clearTimeout(hideT);
      l.removeEventListener("scroll", scroll);
      sb.removeEventListener("pointerdown", down); sb.removeEventListener("pointermove", move);
      sb.removeEventListener("pointerup", end); sb.removeEventListener("pointercancel", end);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="lw" ref={wrap}>
      <div className="list" tabIndex={0} aria-label={label} ref={list}>
        <ol>{children}</ol>
        {more && <p className="more">{more}</p>}
      </div>
      <div className="sb" aria-hidden="true" ref={bar}><i ref={thumb} /></div>
    </div>
  );
}
