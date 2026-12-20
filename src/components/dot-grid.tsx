"use client";
import { useEffect, useRef, useState } from "react";

const GAP = 22, REACH = 120, WAVE = 260;

/** The graph-paper dots behind the headline. They step out of the pencil's way and spring back. Draws only while something moves. */
export function DotGrid() {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = box.current!, canvas = el.querySelector("canvas")!, pen = canvas.getContext("2d");
    if (!pen || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let dots: { x: number; y: number; dx: number; dy: number; vx: number; vy: number }[] = [];
    let mouse: { x: number; y: number } | null = null;
    let frame = 0, width = 0, height = 0;

    const draw = () => {
      frame = 0;
      let moving = false;
      pen.clearRect(0, 0, width, height);
      for (const d of dots) {
        let near = 0;
        if (mouse) {
          const ax = d.x - mouse.x, ay = d.y - mouse.y, far = Math.hypot(ax, ay);
          if (far < REACH && far > 0) {
            near = 1 - far / REACH;
            d.vx += (ax / far) * near * 1.5;
            d.vy += (ay / far) * near * 1.5;
          }
        }
        d.vx = (d.vx - d.dx * 0.09) * 0.8;
        d.vy = (d.vy - d.dy * 0.09) * 0.8;
        d.dx += d.vx;
        d.dy += d.vy;
        if (Math.abs(d.vx) + Math.abs(d.vy) > 0.02) moving = true;
        const push = Math.min(1, Math.hypot(d.dx, d.dy) / 12);
        pen.fillStyle = `rgb(28 29 59 / ${0.13 + Math.max(near, push) * 0.42})`;
        pen.beginPath();
        pen.arc(d.x + d.dx, d.y + d.dy, 1.55 + Math.max(near, push) * 1.3, 0, 7);
        pen.fill();
      }
      if (moving) wake();
    };
    const wake = () => { frame ||= requestAnimationFrame(draw); };
    const size = () => {
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      width = el.clientWidth;
      height = el.clientHeight;
      canvas.width = width * sharp;
      canvas.height = height * sharp;
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      dots = [];
      for (let y = GAP / 2; y < height; y += GAP) for (let x = GAP / 2; x < width; x += GAP) dots.push({ x, y, dx: 0, dy: 0, vx: 0, vy: 0 });
      draw();
      setLive(true);
    };
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const move = (e: PointerEvent) => {
      const p = at(e);
      const inside = p.y > -REACH && p.y < height + REACH;
      if (!inside && !mouse) return;
      mouse = inside ? p : null;
      wake();
    };
    const press = (e: PointerEvent) => {
      const p = at(e);
      if (p.y > height) return;
      for (const d of dots) {
        const ax = d.x - p.x, ay = d.y - p.y, far = Math.hypot(ax, ay) || 1;
        if (far < WAVE) { const hit = (1 - far / WAVE) * 13; d.vx += (ax / far) * hit; d.vy += (ay / far) * hit; }
      }
      wake();
    };
    const leave = () => { mouse = null; wake(); };
    const watcher = new ResizeObserver(size);
    watcher.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <div ref={box} className={`pointer-events-none absolute inset-0 ${live ? "" : "dots"}`} aria-hidden><canvas className="size-full" /></div>;
}
