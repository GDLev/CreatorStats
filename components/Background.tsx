"use client";
// Interactive background: drifting stars, hearts, sparkles, download arrows, gems and pluses in the two platform
// colours. Shapes near the cursor get pushed away, tilt and light up; a click sends out a ripple.
// A single still frame for prefers-reduced-motion; pauses while the tab is hidden.
import { useEffect, useRef } from "react";

// 24x24 icon paths, centred on 0,0. Weights make stars and hearts the most common.
const PATHS = [
  "M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.5l7.1-.6z", // star
  "M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 5 6.6 5c2 0 3.6 1.1 5.4 3 1.8-1.9 3.4-3 5.4-3 3.4 0 5.5 3.4 4.1 6.8C19.5 16.4 12 21 12 21z", // heart
  "M12 2c.6 5 2.9 8.4 10 10-7.1 1.6-9.4 5-10 10-.6-5-2.9-8.4-10-10 7.1-1.6 9.4-5 10-10z", // sparkle
  "M10 3h4v8h4l-6 7-6-7h4zM5 19h14v2H5z", // download arrow
  "M6 3h12l4 6-10 12L2 9z", // gem
  "M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z", // plus
];
const pickShape = () => { const r = Math.random(); return r < .3 ? 0 : r < .55 ? 1 : r < .72 ? 2 : r < .84 ? 3 : r < .94 ? 4 : 5; };

type Shape = { x: number; y: number; s: number; k: number; vx: number; vy: number; r: number; vr: number; c: number; glow: number; ox: number; oy: number };

export default function Background() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current, x = c.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const shapes = PATHS.map(d => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix().translate(-12, -12)); return p; });
    let W = 0, H = 0, blocks: Shape[] = [], cols: string[] = [], raf = 0, alive = true;
    let ripples: { x: number; y: number; t: number }[] = [];
    const mouse = { x: -1e4, y: -1e4 };

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = [css("--mr"), css("--cf"), css("--mute")];
      const n = Math.round(Math.min(90, W * H / 16000));
      blocks = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, s: 10 + Math.random() * 14, k: pickShape(),
        vx: (Math.random() - .5) * .15, vy: -.1 - Math.random() * .25,
        r: (Math.random() - .5) * .8, vr: (Math.random() - .5) * .003,
        c: Math.random() < .42 ? 0 : Math.random() < .72 ? 1 : 2, glow: 0, ox: 0, oy: 0,
      }));
    }

    function frame() {
      x.clearRect(0, 0, W, H);
      for (const r of ripples) r.t += 1;
      ripples = ripples.filter(r => r.t < 70);
      for (const b of blocks) {
        b.x += b.vx; b.y += b.vy; b.r += b.vr;
        if (b.y < -30) { b.y = H + 30; b.x = Math.random() * W; }
        if (b.x < -30) b.x = W + 30; else if (b.x > W + 30) b.x = -30;
        const dx = b.x + b.ox - mouse.x, dy = b.y + b.oy - mouse.y, d = Math.hypot(dx, dy), near = Math.max(0, 1 - d / 160);
        for (const r of ripples) {
          const rx = b.x - r.x, ry = b.y - r.y, rd = Math.hypot(rx, ry), ring = r.t * 7;
          const hit = Math.max(0, 1 - Math.abs(rd - ring) / 40) * (1 - r.t / 70);
          if (hit) { b.ox += rx / (rd || 1) * hit * 3; b.oy += ry / (rd || 1) * hit * 3; b.glow = Math.max(b.glow, hit); }
        }
        b.ox += (dx / (d || 1)) * near * 2.2; b.oy += (dy / (d || 1)) * near * 2.2;
        b.ox *= .93; b.oy *= .93;
        b.glow = Math.max(near, b.glow * .95);
        x.save(); x.translate(b.x + b.ox, b.y + b.oy); x.rotate(b.r + b.glow * .6);
        x.scale(b.s / 24, b.s / 24);
        x.globalAlpha = .2 + b.glow * .6; x.fillStyle = cols[b.c];
        x.fill(shapes[b.k]);
        x.restore();
      }
      if (alive && !still && !document.hidden) raf = requestAnimationFrame(frame);
    }

    const move = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const leave = () => { mouse.x = mouse.y = -1e4; };
    const down = (e: PointerEvent) => { if (!(e.target as Element).closest("a,button,input,summary")) ripples.push({ x: e.clientX, y: e.clientY, t: 0 }); };
    const onResize = () => { resize(); if (still) frame(); };
    const onVisible = () => { if (!document.hidden && !still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerleave", leave);
    addEventListener("pointerdown", down);
    addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisible);
    resize(); frame();
    return () => {
      alive = false; cancelAnimationFrame(raf);
      removeEventListener("pointermove", move); removeEventListener("pointerleave", leave); removeEventListener("pointerdown", down);
      removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <canvas id="bg" ref={ref} aria-hidden="true" />;
}
