"use client";
import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts up the first time it's seen. The real number is in the page from the start. */
export function CountIn({ to }: { to: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const seen = useInView(box, { once: true, amount: 0.6 });
  useEffect(() => {
    const span = box.current;
    if (!span || !seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const run = animate(0, to, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { span.textContent = Math.round(v).toLocaleString("en-US"); } });
    return () => { run.stop(); span.textContent = to.toLocaleString("en-US"); };
  }, [seen, to]);
  return <span ref={box} className="tabular-nums">{to.toLocaleString("en-US")}</span>;
}
