"use client";
import { useEffect, useRef } from "react";
import shape from "@/lib/logo.json";

const SECONDS_PER_TURN = 5;
const REST_TILT = -10;
const INK = "#1c1d3b";

/**
 * The logo as a thick 3D badge. It turns by itself, and anyone can grab it and spin it any way they like.
 * It's built from the picture itself, stacked in thin slices, so it needs no 3D library. New picture: see scripts/make-logo.mjs.
 */
export function Logo3D({ width, className = "" }: { width: number; className?: string }) {
  const height = (width * shape.height) / shape.width;
  const thick = Math.max(5, width * 0.11);
  const slices = Math.round(Math.min(26, Math.max(7, thick)));
  const box = useRef<HTMLSpanElement>(null);
  const badge = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const area = box.current!;
    const body = badge.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const idle = 360 / SECONDS_PER_TURN;
    let turn = still.matches ? -24 : 0;
    let tilt = REST_TILT;
    let speed = { turn: still.matches ? 0 : idle, tilt: 0 };
    let held: { id: number; x: number; y: number; at: number } | null = null;
    let moved = 0;
    let before = 0;
    let request = 0;

    const draw = () => { body.style.transform = `rotateX(${tilt.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg)`; };
    const step = (now: number) => {
      // The small one in the menu is on every page, so it moves at half the frame rate to leave more time for clicks.
      if (width < 60 && !held && now - before < 30) { request = requestAnimationFrame(step); return; }
      const seconds = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (!held) {
        // A flick carries on, then eases back to the usual turn.
        const ease = 1 - Math.exp(-seconds * 1.6);
        speed.turn += ((still.matches ? 0 : idle) - speed.turn) * ease;
        speed.tilt += (0 - speed.tilt) * ease;
        turn += speed.turn * seconds;
        tilt += speed.tilt * seconds;
        // Come upright again the short way round.
        const off = ((((tilt - REST_TILT) % 360) + 540) % 360) - 180;
        tilt -= off * (1 - Math.exp(-seconds * 0.7));
        draw();
      }
      request = requestAnimationFrame(step);
    };
    const run = (on: boolean) => {
      cancelAnimationFrame(request);
      if (on) { before = performance.now(); request = requestAnimationFrame(step); }
    };
    const watcher = new IntersectionObserver(([entry]) => { run(entry.isIntersecting); });

    const down = (e: PointerEvent) => {
      moved = 0;
      if (e.button !== 0) return;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      speed = { turn: 0, tilt: 0 };
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const perPixel = Math.max(0.6, 190 / width);
      const dx = (e.clientX - held.x) * perPixel;
      const dy = (held.y - e.clientY) * perPixel;
      const seconds = Math.max(0.008, (e.timeStamp - held.at) / 1000);
      moved += Math.hypot(e.clientX - held.x, e.clientY - held.y);
      // Only now is it a drag, so a plain click still follows the link.
      if (moved > 4 && !area.hasPointerCapture(e.pointerId)) area.setPointerCapture(e.pointerId);
      // Seen from behind or upside down, the badge still follows the pointer.
      const flipped = Math.cos((tilt * Math.PI) / 180) < 0 ? -1 : 1;
      turn += dx * flipped;
      tilt += dy;
      const cap = (v: number) => Math.max(-720, Math.min(720, v));
      speed = { turn: cap((dx * flipped) / seconds), tilt: cap(dy / seconds) };
      held = { id: held.id, x: e.clientX, y: e.clientY, at: e.timeStamp };
      draw();
    };
    const up = (e: PointerEvent) => {
      if (!held) return;
      // Held still before letting go: no flick.
      if (e.timeStamp - held.at > 90) speed = { turn: 0, tilt: 0 };
      held = null;
    };
    const click = (e: MouseEvent) => {
      if (moved > 4) { e.preventDefault(); e.stopPropagation(); }
      moved = 0;
    };
    const noDrag = (e: Event) => e.preventDefault();

    draw();
    watcher.observe(area);
    area.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    area.addEventListener("click", click, true);
    area.addEventListener("dragstart", noDrag);
    return () => {
      run(false);
      watcher.disconnect();
      area.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      area.removeEventListener("click", click, true);
      area.removeEventListener("dragstart", noDrag);
    };
  }, [width]);

  const picture = { backgroundImage: "url(/logo.webp)", backgroundSize: "100% 100%", backfaceVisibility: "hidden" as const };
  const edge = { background: INK, maskImage: "url(/logo.webp)", maskSize: "100% 100%", WebkitMaskImage: "url(/logo.webp)", WebkitMaskSize: "100% 100%" };
  const half = thick / 2;
  // A little thinner than the badge, so it doesn't show through the front.
  const strip = thick * 0.84;
  return (
    <span ref={box} aria-hidden className={`logo-3d relative block shrink-0 touch-none select-none ${className}`} style={{ width, height, perspective: width * 5 }}>
      <span ref={badge} className="absolute inset-0 block" style={{ transformStyle: "preserve-3d", transform: `rotateX(${REST_TILT}deg) rotateY(0deg)` }}>
        {Array.from({ length: slices }, (_, i) => (
          <span key={i} className="absolute inset-0" style={{ ...edge, transform: `translateZ(${(-half + (thick * (i + 0.5)) / slices).toFixed(2)}px)` }} />
        ))}
        {/* Slices vanish when seen exactly from the side, so solid strips fill in the edge. */}
        {shape.columns.map(([x, from, to]) => (
          <span key={`c${x}${from}`} className="absolute" style={{ background: INK, width: strip, left: x * width - strip / 2, top: from * height, height: (to - from) * height, transform: "rotateY(90deg)" }} />
        ))}
        {shape.rows.map(([y, from, to]) => (
          <span key={`r${y}${from}`} className="absolute" style={{ background: INK, height: strip, top: y * height - strip / 2, left: from * width, width: (to - from) * width, transform: "rotateX(90deg)" }} />
        ))}
        <span className="absolute inset-0" style={{ ...picture, transform: `translateZ(${half}px)` }} />
        <span className="absolute inset-0" style={{ ...picture, transform: `rotateY(180deg) translateZ(${half}px)` }} />
      </span>
    </span>
  );
}
