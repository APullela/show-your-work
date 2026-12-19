"use client";
import { motion, useReducedMotion } from "motion/react";

const COLORS = ["#ffc400", "#3346d3", "#ff6f91", "#1fb37a", "#ff8a3d"];
const PIECES = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2;
  const far = 70 + ((i * 47) % 80);
  return { x: Math.cos(angle) * far * 1.5, y: Math.sin(angle) * far - 30, spin: (i * 97) % 360, color: COLORS[i % 5] };
});

/** One short burst when the teacher finds the mistake. */
export function Confetti() {
  if (useReducedMotion()) return null;
  return (
    <span className="pointer-events-none absolute top-4 left-24" aria-hidden>
      {PIECES.map((p, i) => (
        <motion.span key={i} className="absolute h-3 w-2 rounded-[2px]" style={{ background: p.color }} initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: p.x, y: [0, p.y, p.y + 90], opacity: [1, 1, 0], rotate: p.spin + 180 }} transition={{ duration: 1.2, ease: "easeOut", times: [0, 0.45, 1] }} />
      ))}
    </span>
  );
}
