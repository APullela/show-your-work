"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";

const WORK = ["The outside is something to the 5th.", "The inside is 3x² + 1.", "dy/dx = 5(3x² + 1)⁴", "Done!"];
const WRONG = 2;

function Paper({ marked }: { marked: boolean }) {
  return (
    <div className={`sheet h-full ${marked ? "" : "shadow-none"}`}>
      <div className="flex items-center gap-3 pb-3">
        <Avatar name="Jordan" size={44} />
        <p className="leading-tight"><b>Jordan</b><br /><span className="text-soft">Find dy/dx if y = (3x² + 1)⁵</span></p>
      </div>
      <ol className="hand-quick text-[clamp(1.05rem,2.1vw,1.35rem)]">
        {WORK.map((line, i) => (
          <li key={line} className="relative flex min-h-14 items-center border-b-2 border-rule">
            <span className="absolute -left-9 font-sans text-base text-soft">{i + 1}</span>
            {marked && i === WRONG ? (
              <span className="rounded-[50%] border-[3px] border-pen px-4 py-1">{line}</span>
            ) : (
              <span className={marked ? "" : i === WRONG ? "px-[19px]" : ""}>{line}</span>
            )}
          </li>
        ))}
      </ol>
      <p className={`min-h-18 pt-4 font-sans leading-snug font-bold ${marked ? "pl-[34%] text-pen" : "text-soft"}`}>
        {marked ? "Forgot the derivative of the inside: times 6x" : "Looks done…"}
      </p>
    </div>
  );
}

/** Before and after: drag across the page to uncover the mistake. */
export function HeroSlider() {
  const [value, setValue] = useState(50);
  const touched = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const controls = animate(96, 38, {
      duration: 1.6,
      delay: 0.5,
      ease: [0.5, 0, 0.2, 1],
      onUpdate: (v) => !touched.current && setValue(v),
    });
    return () => controls.stop();
  }, [reduced]);

  return (
    <figure>
      <div className="relative rounded-md has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ink">
        <Paper marked />
        <div className="absolute inset-0" style={{ clipPath: `inset(-40px ${100 - value}% -40px -40px)` }} aria-hidden>
          <Paper marked={false} />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-ink" style={{ left: `${value}%` }}>
          <span className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full bg-ink text-white shadow-lg">
            <svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
            </svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onPointerDown={() => (touched.current = true)}
          onChange={(e) => {
            touched.current = true;
            setValue(Number(e.target.value));
          }}
          aria-label="Uncover the mistake in Jordan's work"
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
      <figcaption className="pt-4 text-center font-bold">Drag to uncover the mistake</figcaption>
    </figure>
  );
}
