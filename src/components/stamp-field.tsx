"use client";
import { useState } from "react";

const STAMPS = [
  { text: "Nice!", color: "#ff9fb8" },
  { text: "★", color: "#8ec5ff" },
  { text: "✓", color: "#7fdfae" },
  { text: "Show your work", color: "#ffffff" },
  { text: "A+", color: "#ffab73" },
  { text: "So close", color: "#c0aaff" },
];
const MOST = 8;

/** Click any empty spot and a grading sticker gets stuck there. It peels off by itself. Just for fun. */
export function StampField({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const [stuck, setStuck] = useState<{ id: number; x: number; y: number }[]>([]);
  return (
    <div
      className={className}
      onClick={(e) => {
        if ((e.target as Element).closest("a, button, input, label, h1, p, .cursor-ew-resize")) return;
        const box = e.currentTarget.getBoundingClientRect();
        // The border at the top leaves room for the navbar, and positions start below it.
        const at = { x: e.clientX - box.left, y: e.clientY - box.top - e.currentTarget.clientTop };
        setStuck((all) => [...all.slice(1 - MOST), { id: (all.at(-1)?.id ?? -1) + 1, ...at }]);
      }}
    >
      {children}
      {stuck.map((s) => {
        const { text, color } = STAMPS[s.id % STAMPS.length];
        return (
          <span key={s.id} aria-hidden className="stamped z-10" style={{ left: s.x, top: s.y }} onAnimationEnd={(e) => e.animationName === "stamp-off" && setStuck((all) => all.filter((x) => x.id !== s.id))}>
            <span className="block -translate-1/2 rounded-full border-4 border-white px-4 py-2 font-display text-xl font-extrabold whitespace-nowrap shadow-[0_0_0_2px_var(--color-ink),0_5px_8px_rgb(28_29_59/0.3)]" style={{ background: color, rotate: `${((s.id * 47) % 30) - 15}deg` }}>{text}</span>
          </span>
        );
      })}
    </div>
  );
}
