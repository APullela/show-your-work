"use client";
import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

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
        x.set((e.clientX - box.left - box.width / 2) * 0.22);
        y.set((e.clientY - box.top - box.height / 2) * 0.3);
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

/** Liquid heart: fills with one quarter for each feedback goal met. */
export function LiquidHeart({ met }: { met: number }) {
  const level = 29 - (met / 4) * 26;
  return (
    <svg viewBox="0 0 32 32" width="64" height="64" role="img" aria-label={`${met} of 4 feedback goals met`} className="pulse-once shrink-0">
      <clipPath id="heart"><path d="M16 28C6 20.500 3 16 3 11a6.500 6.500 0 0 1 13-2.200A6.500 6.500 0 0 1 29 11c0 5-3 9.500-13 17z" /></clipPath>
      <g clipPath="url(#heart)">
        <rect width="32" height="32" fill="#fbd3db" />
        <motion.g initial={{ y: 32 }} animate={{ y: level }} transition={{ type: "spring", stiffness: 40, damping: 9 }}>
          <path className="wave" d="M-32 2q4-3 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0v40h-64z" fill="#c8193c" />
        </motion.g>
      </g>
    </svg>
  );
}
