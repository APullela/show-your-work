"use client";
import { motion, useScroll, useTransform } from "motion/react";

const STICKERS = [
  { at: "top-[21%] left-[45%]", turn: -12, speed: -70, size: 62, art: <><path d="M32 5l8 17 19 2-14 13 4 19-17-9-17 9 4-19L5 24l19-2z" fill="#ff9fb8" /></> },
  { at: "bottom-[7%] left-[1.5%]", turn: 10, speed: -120, size: 74, art: <><circle cx="32" cy="32" r="26" fill="#7fdfae" /><path d="M19 33l9 9 18-20" fill="none" strokeWidth="6" /></> },
  { at: "top-[25%] right-[1.5%]", turn: 14, speed: -50, size: 70, art: <><rect x="6" y="10" width="52" height="44" rx="12" fill="#8ec5ff" /><path d="M22 22l20 20M42 22L22 42" strokeWidth="6" /></> },
  { at: "bottom-[9%] right-[46%]", turn: -8, speed: -90, size: 60, art: <><path d="M32 4c15 0 27 10 27 24S47 52 32 52l-13 9 2-12C11 45 5 37 5 28 5 14 17 4 32 4z" fill="#fff" /><path d="M25 23c0-9 14-9 14 0 0 6-7 6-7 12M32 42v.5" fill="none" strokeWidth="5" /></> },
];

/** Stickers around the hero. They bob gently and drift as the page scrolls. Hidden on small screens. */
export function Doodles() {
  return <div className="pointer-events-none absolute inset-0 max-xl:hidden" aria-hidden>{STICKERS.map((s, i) => <Sticker key={i} {...s} delay={i * 0.7} />)}</div>;
}

function Sticker({ at, turn, speed, size, art, delay }: (typeof STICKERS)[number] & { delay: number }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, speed]);
  return (
    <motion.div className={`absolute ${at}`} style={{ y }}>
      <motion.svg viewBox="0 0 64 64" width={size} height={size} stroke="#1c1d3b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ scale: 0, rotate: turn * 4 }} animate={{ scale: 1, rotate: turn }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.5 + delay * 0.2 }}>
        <g className="bob" style={{ animationDelay: `${-delay}s` }}>{art}</g>
      </motion.svg>
    </motion.div>
  );
}
