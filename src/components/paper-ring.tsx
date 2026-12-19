"use client";
import { motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { Avatar } from "./avatar";

export type RingPaper = { name: string; course: string; line: string; color: string; code: boolean };

/** Cylinder carousel: student papers on a slowly turning ring. Drag to spin it. */
export function PaperRing({ papers }: { papers: RingPaper[] }) {
  const box = useRef<HTMLDivElement>(null);
  const visible = useInView(box);
  const reduced = useReducedMotion();
  const turn = useMotionValue(0);
  const speed = useRef(-7);
  const drag = useRef<{ x: number; t: number } | null>(null);
  const step = 360 / papers.length;

  useAnimationFrame((_, delta) => {
    if (!visible || drag.current) return;
    const rest = reduced ? 0 : -7;
    speed.current += (rest - speed.current) * Math.min(delta / 900, 1);
    if (Math.abs(speed.current) > 0.05) turn.set(turn.get() + (speed.current * Math.min(delta, 50)) / 1000);
  });

  return (
    <div
      ref={box}
      role="group"
      aria-label="Examples of student mistakes. Use the left and right arrow keys to turn."
      tabIndex={0}
      className="ring-stage cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, t: e.timeStamp }; speed.current = 0; }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const moved = (e.clientX - drag.current.x) * 0.22;
        speed.current = Math.max(-220, Math.min(220, (moved / Math.max(e.timeStamp - drag.current.t, 8)) * 1000));
        turn.set(turn.get() + moved);
        drag.current = { x: e.clientX, t: e.timeStamp };
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") turn.set(turn.get() - step);
        if (e.key === "ArrowLeft") turn.set(turn.get() + step);
      }}
    >
      <div className="ring-back">
      <motion.ul className="paper-ring" style={{ rotateY: turn }}>
        {papers.map((p, i) => (
          <li key={p.name} className="ring-card" style={{ transform: `rotateY(${i * step}deg) translateZ(var(--r))` }}>
            <div className="flex h-full flex-col justify-between rounded-lg p-4 text-ink" style={{ background: p.color }}>
              <p className="flex items-center gap-2 leading-tight"><Avatar name={p.name} size={40} /><span><b>{p.name}</b><br /><span className="text-base">{p.course}</span></span></p>
              <p className={`rounded bg-white px-3 py-4 leading-snug ${p.code ? "hand-code" : "hand-quick text-lg"}`}><span className="underline decoration-pen decoration-wavy decoration-2 underline-offset-4">{p.line}</span></p>
            </div>
          </li>
        ))}
      </motion.ul>
      </div>
    </div>
  );
}
