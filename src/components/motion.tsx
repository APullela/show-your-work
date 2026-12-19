"use client";
import { MotionConfig } from "motion/react";

/** Turns movement off for people who ask their device for less motion. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
