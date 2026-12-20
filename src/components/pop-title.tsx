"use client";
import { useEffect, useRef } from "react";

const REACH = 130;

/** Cut-out letters that stand up one by one, then hop out of the way of the pencil. Screen readers get the heading's own label. */
export function PopTitle({ lines, marked }: { lines: string[]; marked: number }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const area = box.current!;
    const letters = [...area.querySelectorAll<HTMLElement>("[data-letter]")];
    let frame = 0, near = false;
    const move = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      const close = e.clientX > r.left - REACH && e.clientX < r.right + REACH && e.clientY > r.top - REACH && e.clientY < r.bottom + REACH;
      if (frame || (!close && !near)) return;
      near = close;
      frame = requestAnimationFrame(() => {
        frame = 0;
        // Measured from where each letter rests, not from where it has hopped to.
        for (const l of letters) {
          const dx = e.clientX - (r.left + l.offsetLeft + l.offsetWidth / 2), dy = e.clientY - (r.top + l.offsetTop + l.offsetHeight / 2);
          const pull = Math.max(0, 1 - Math.hypot(dx, dy) / REACH) ** 2;
          l.style.transform = pull > 0.002 ? `translateY(${(-20 * pull).toFixed(1)}px) rotate(${(-dx * 0.22 * pull).toFixed(1)}deg) scale(${(1 + 0.16 * pull).toFixed(3)})` : "";
        }
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);

  // The white edges are a copy behind all the letters, so no letter's edge covers the one next to it.
  const layer = (edge: boolean) => lines.map((line, row) => {
    const before = lines.slice(0, row).join("").length;
    return (
      <span key={line} className="block whitespace-nowrap">
        {line.split(" ").map((word, w, words) => {
          const start = before + words.slice(0, w).join("").length;
          const chars = [...word].map((c, i) => (
            <span key={i} data-letter className="pop-letter"><span className={edge ? "pop-edge" : ""} style={{ animationDelay: `${(start + i) * 0.032}s` }}>{c}</span></span>
          ));
          return <span key={w}>{w > 0 && " "}{chars}</span>;
        })}
      </span>
    );
  });
  return (
    <span ref={box} className="relative block" aria-hidden>
      <span className="absolute inset-0 block">{layer(true)}</span>
      <span className="absolute inset-0 block" style={{ top: `${(marked / lines.length) * 100}%` }}><span className="marker block w-max text-transparent select-none">{lines[marked]}</span></span>
      <span className="relative block">{layer(false)}</span>
    </span>
  );
}
