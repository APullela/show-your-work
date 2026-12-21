"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Avatar } from "./avatar";

/** A school ID badge on a lanyard. It swings a little when the pointer moves across it. */
export function IdBadge({ name, id, joined, confirmed }: { name: string; id: string; joined: string; confirmed: boolean }) {
  const still = useReducedMotion();
  const pull = useMotionValue(0);
  const swing = useSpring(pull, { stiffness: 120, damping: 7, mass: 0.8 });
  const rotate = useTransform(swing, (v) => (still ? 0 : v));
  // A made-up barcode, the same every time for the same account
  const bars = [...id.padEnd(24, "x")].slice(0, 24).map((c) => 1 + (c.charCodeAt(0) % 4));

  return (
    <div className="relative hidden h-full justify-center lg:flex" aria-hidden>
      <motion.div
        style={{ rotate, transformOrigin: "50% 0%" }}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); pull.set(((e.clientX - r.left) / r.width - 0.5) * -14); }}
        onPointerLeave={() => pull.set(0)}
        className="flex flex-col items-center"
      >
        {/* the strap */}
        <div className="relative h-24 w-9">
          <span className="absolute inset-x-1 top-0 bottom-0 rounded-b-md border-2 border-t-0 border-ink bg-[repeating-linear-gradient(135deg,#3346d3_0_10px,#4b5df0_10px_20px)]" />
        </div>
        {/* the clip */}
        <span className="relative z-10 -mt-2 h-7 w-12 rounded-lg border-2 border-ink bg-[#d9dee9]"><span className="absolute inset-x-3 top-2 h-2 rounded-full border-2 border-ink bg-white" /></span>
        <div className="-mt-1 w-64 rotate-1 overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-[-6px_6px_0_var(--color-ink)]">
          <div className="flex items-center justify-between border-b-2 border-ink bg-mark px-4 py-2.5">
            <b className="font-display text-lg">Show Your Work</b>
            <span className="rounded-full border-2 border-ink bg-white px-2 text-sm font-bold">Staff</span>
          </div>
          <div className="flex flex-col items-center gap-2 px-5 pt-5 pb-4 text-center">
            <span className="overflow-hidden rounded-md border-2 border-ink"><Avatar name={name} mood="happy" size={92} photo /></span>
            <b className="pt-1 text-xl leading-tight wrap-anywhere">{name}</b>
            <span className="text-soft">Teacher in training</span>
            <span className="text-sm text-soft">Joined {joined}</span>
            {confirmed && <span className="-rotate-6 rounded-md border-2 border-good px-2 text-sm font-bold tracking-wide text-good uppercase">Email confirmed</span>}
          </div>
          <div className="flex h-10 items-end justify-center gap-[2px] border-t-2 border-dashed border-rule px-5 pb-2">
            {bars.map((w, i) => <span key={i} className="h-6 bg-ink" style={{ width: w }} />)}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
