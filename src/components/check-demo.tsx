"use client";
import { motion, useInView } from "motion/react";
import { useStill } from "@/lib/use-still";
import { useEffect, useRef, useState } from "react";
import { mathText } from "@/lib/math-text";

type Example = { tab: string; prompt: string; lines: string[]; key: { line: number; idea: string }; found: { line: number | null; idea: string }; saved: boolean; why: string };

const EXAMPLES: Example[] = [
  {
    tab: "One that passes",
    prompt: "Find the derivative of y = (3x² + 1)⁵.",
    lines: ["The outside is something to the 5th.", "The inside is 3x² + 1.", "y' = 5(3x² + 1)⁴", "Done!"],
    key: { line: 3, idea: "Forgets to multiply by the inside derivative" },
    found: { line: 3, idea: "Forgets to multiply by the inside derivative" },
    saved: true,
    why: "Same line, same idea. It's saved, and a teacher can meet this student.",
  },
  {
    tab: "One that doesn't",
    prompt: "Solve x² = 9.",
    lines: ["I need a number that squares to 9.", "3 works, and so does -3.", "So x = 3 or x = -3."],
    key: { line: 2, idea: "Thinks a square root can be negative" },
    found: { line: null, idea: "Every line is right" },
    saved: false,
    why: "The writer marked a line that's correct. The two don't agree, so nobody ever sees this one.",
  },
];
const STEP_MS = 1100;

/** The check every AI question goes through, played one step at a time. */
export function CheckDemo() {
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.4 });
  const [at, setAt] = useState(0);
  const [step, setStep] = useState(0);
  const shown = still ? 3 : step;
  const ex = EXAMPLES[at];

  useEffect(() => {
    if (!seen || still || step >= 3) return;
    const timer = setTimeout(() => setStep(step + 1), step ? STEP_MS : 400);
    return () => clearTimeout(timer);
  }, [seen, still, step, at]);

  const card = (n: number, title: string, text: React.ReactNode, color = "#fff") => (
    <motion.li key={`${at}-${n}`} initial={false} animate={shown >= n ? { opacity: 1, x: 0 } : { opacity: 0, x: 24 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="rounded-2xl px-5 py-4 shadow-md" style={{ background: color }} aria-hidden={shown < n}>
      <b className="text-lg">{title}</b>
      <p className="pt-0.5">{text}</p>
    </motion.li>
  );
  return (
    <div ref={box}>
      <div className="flex flex-wrap gap-2 pb-7" role="group" aria-label="Choose an example">
        {EXAMPLES.map((e, i) => (
          <button key={e.tab} aria-pressed={at === i} onClick={() => { setAt(i); setStep(0); }} className={`min-h-12 rounded-full border-2 border-ink px-5 font-bold transition-colors ${at === i ? "bg-ink text-white" : "bg-white hover:bg-mark"}`}>{e.tab}</button>
        ))}
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="sheet">
          <p className="pb-3 text-lg leading-snug font-bold">{mathText(ex.prompt)}</p>
          <ol className="hand-neat text-[1.3rem] leading-snug">
            {ex.lines.map((line, i) => (
              <li key={line} className="relative flex min-h-13 items-center border-b-2 border-rule px-2 py-2">
                <span className="absolute top-3 -left-9 w-6 text-center font-sans text-base text-soft" aria-hidden>{i + 1}</span>
                {shown >= 1 && ex.key.line === i + 1 && <span key={at} className="highlight absolute inset-x-0 inset-y-1 rounded bg-desk/70" />}
                <span className="relative">{line}</span>
              </li>
            ))}
          </ol>
        </div>
        <ol className="space-y-4" aria-live="polite">
          {card(1, "1. AI writes the work and the key", <>It marks line {ex.key.line}: “{ex.key.idea}.”</>)}
          {card(2, "2. A second AI check works without the key", <>{ex.found.line === null ? "It finds no mistake" : `It finds line ${ex.found.line}`}: “{ex.found.idea}.”</>)}
          {card(3, ex.saved ? "3. They agree, so it's saved" : "3. They disagree, so it's thrown out", ex.why, ex.saved ? "#7fdfae" : "#ff9fb8")}
        </ol>
      </div>
    </div>
  );
}
