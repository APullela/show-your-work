"use client";
import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Magnetic button: leans toward the pointer as it gets close. */
export function MagneticLink({ href, className = "", children }: { href: string; className?: string; children: React.ReactNode }) {
  const x = useSpring(0, { stiffness: 260, damping: 18 });
  const y = useSpring(0, { stiffness: 260, damping: 18 });
  return (
    <motion.span
      className="-m-6 inline-block p-6"
      onPointerMove={(e) => {
        if (!fine()) return;
        const box = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - box.left - box.width / 2) * 0.09);
        y.set((e.clientY - box.top - box.height / 2) * 0.16);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      <motion.span className="inline-block" style={{ x, y }}><Link href={href} className={`btn ${className}`}>{children}</Link></motion.span>
    </motion.span>
  );
}

/** Tilts a card toward the pointer. */
export function Tilt({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const rotateX = useSpring(0, { stiffness: 300, damping: 22 });
  const rotateY = useSpring(0, { stiffness: 300, damping: 22 });
  return (
    <motion.div
      className={className}
      style={{ rotateX, rotateY, transformPerspective: 700 }}
      onPointerMove={(e) => {
        if (!fine()) return;
        const box = e.currentTarget.getBoundingClientRect();
        rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 14);
        rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -14);
      }}
      onPointerLeave={() => { rotateX.set(0); rotateY.set(0); }}
    >
      {children}
    </motion.div>
  );
}

/** Hold to confirm, for things that can't be undone. Works with a held key too. */
export function HoldButton({ onConfirm, className = "", children }: { onConfirm: () => void; className?: string; children: React.ReactNode }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => { clearTimeout(timer.current); setHolding(false); };
  const start = () => {
    if (holding) return;
    setHolding(true);
    timer.current = setTimeout(onConfirm, 1100);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`relative overflow-hidden select-none ${className}`}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); } }}
      onKeyUp={stop}
    >
      <span className="absolute inset-0 origin-left bg-pen/25" style={{ transform: `scaleX(${holding ? 1 : 0})`, transition: `transform ${holding ? 1.1 : 0.2}s linear` }} aria-hidden />
      <span className="relative">{children}</span>
    </button>
  );
}

/** Counts up to a score. The real number is in the page from the start. */
export function CountUp({ to }: { to: number }) {
  const value = useMotionValue(to);
  const text = useTransform(value, (v) => Math.round(v));
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controls = animate(value, [0, to], { duration: 1, ease: [0.2, 0.8, 0.2, 1] });
    return () => controls.stop();
  }, [to, value]);
  return <motion.span>{text}</motion.span>;
}

const HEART = "M16 28C6 20.5 3 16 3 11a6.5 6.5 0 0 1 13-2.200A6.5 6.5 0 0 1 29 11c0 5-3 9.5-13 17z";
const WAVE = "M-32 2q4-3 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0v44h-64z";

/** Liquid heart: each goal met pours in a quarter. A full one pops, shines, throws off small hearts and keeps beating. */
export function LiquidHeart({ met }: { met: number }) {
  const id = useId();
  const full = met >= 4;
  // Full goes past the top, so no pale gap is left above the waves.
  const level = full ? -6 : 27 - (met / 4) * 23;
  const pour = { duration: 0.5 + met * 0.22, ease: [0.3, 0.1, 0.3, 1] as const };
  return (
    <span className={`heart ${full ? "heart-full" : ""}`} style={{ "--pour": `${pour.duration}s` } as React.CSSProperties}>
      {full && <span aria-hidden>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <svg key={i} viewBox="0 0 32 32" className="heart-bit" style={{ "--turn": `${i * 45 + 22}deg`, "--far": i % 2 ? "46px" : "58px" } as React.CSSProperties}><path d={HEART} fill={["#ff5c7a", "#ffd23f", "#c8193c", "#ff9fb8"][i % 4]} /></svg>)}</span>}
      <svg viewBox="0 0 32 32" width="76" height="76" role="img" aria-label={`${met} of 4 feedback goals met`} className="heart-body">
        <clipPath id={id}><path d={HEART} /></clipPath>
        <g clipPath={`url(#${id})`}>
          <rect width="32" height="32" fill="#ffe3e9" />
          {met > 0 && (
            <motion.g initial={{ y: 32 }} animate={{ y: level }} transition={pour}>
              <path className="wave wave-back" d={WAVE} transform="translate(0 -1.5)" fill="#ff7d95" />
              <path className="wave" d={WAVE} fill="#e0294d" />
              <rect x="0" y="14" width="32" height="34" fill="#c8193c" opacity="0.45" />
            </motion.g>
          )}
          {met > 0 && [[10, 0], [16.5, 0.35], [21.5, 0.15], [13, 0.6]].map(([x, wait]) => <circle key={x} className="heart-bubble" cx={x} cy="28" r={x % 2 ? 0.9 : 1.3} fill="#fff" style={{ animationDelay: `${wait}s` }} />)}
          {full && <rect className="heart-shine" x="-14" y="-4" width="8" height="40" fill="#fff" opacity="0.65" />}
        </g>
        <path d="M7.2 11.500a3.2 3.2 0 0 1 2.6-3.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity={met > 2 ? 0.9 : 0} className="heart-glint" />
        <path d={HEART} fill="none" stroke="#1c1d3b" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
