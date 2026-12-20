"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * A die-cut sticker. Its corner lifts when pointed at, and it can be picked up, dragged and let go, and it sticks itself back.
 * The fold is one clipped copy of the sticker plus its mirrored back, see `.sticker` in globals.css.
 */
export function Sticker({ color, size = 88, tilt = 0, children }: { color: string; size?: number; tilt?: number; children: React.ReactNode }) {
  const still = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className="sticker touch-none"
      style={{ width: size, height: size, rotate: tilt }}
      drag={!still}
      dragSnapToOrigin
      dragElastic={0.9}
      dragTransition={{ bounceStiffness: 260, bounceDamping: 16 }}
      whileDrag={{ scale: 1.18, rotate: tilt + 8, zIndex: 20 }}
    >
      <span className="sticker-turn">
        <span className="sticker-front"><span className="sticker-art" style={{ background: color }}>{children}</span></span>
        <span className="sticker-back" />
      </span>
    </motion.span>
  );
}
