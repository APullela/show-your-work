"use client";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Avatar } from "./avatar";
import { Confetti } from "./confetti";
import { Tick } from "./coaching-card";
import { mathText } from "@/lib/math-text";

const CLASS: { name: string; line: string; shared: boolean; why?: string }[] = [
  { name: "Maya", line: "4(3x² + 1)³", shared: true },
  { name: "Priya", line: "24x(3x² + 1)³", shared: false, why: "Priya got it right. The 24x is 4 times 6x." },
  { name: "Leo", line: "Power rule, so 4 · (3x² + 1)³", shared: true },
  { name: "Zoe", line: "Bring down the 4: 4(3x² + 1)³", shared: true },
  { name: "Dev", line: "4(3x² + 1)³ · 6x", shared: false, why: "Dev got it right. The 6x is the derivative of the inside." },
];
const GROUP = CLASS.filter((s) => s.shared).length;

/** A tiny version of the whole class mode: tap the students who share one wrong idea. */
export function ClassTeaser() {
  const still = useReducedMotion();
  const shake = useAnimationControls();
  const [found, setFound] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [ruledOut, setRuledOut] = useState<string[]>([]);
  const won = found.length === GROUP;
  const tap = (s: (typeof CLASS)[number]) => {
    if (s.shared) {
      const next = [...found, s.name];
      setFound(next);
      setNote(next.length === GROUP ? "" : `Yes. ${GROUP - next.length} more ${GROUP - next.length === 1 ? "thinks" : "think"} like ${s.name}.`);
    } else {
      setRuledOut([...ruledOut, s.name]);
      setNote(s.why ?? "");
      if (!still) shake.start((name) => (name === s.name ? { x: [0, -7, 7, -5, 5, 0], transition: { duration: 0.4 } } : {}));
    }
  };
  return (
    <div className="relative">
      {won && <Confetti />}
      <p className="text-lg font-bold">Find dy/dx if y = (3x² + 1)⁴.</p>
      <p aria-live="polite" className="min-h-16 pt-1 pb-3 text-lg leading-snug">{won ? "You found the group! They all forgot the derivative of the inside. One good message helps all three." : note || `Tap the ${GROUP} who share a mistake.`}</p>
      <ul className="grid grid-cols-6 gap-3">
        {CLASS.map((s, i) => {
          const on = found.includes(s.name), out = ruledOut.includes(s.name);
          return (
            <motion.li key={s.name} custom={s.name} animate={shake} className={`col-span-3 sm:col-span-2 ${i === 3 ? "sm:col-start-2" : ""} ${i === 4 ? "max-sm:col-start-2 max-sm:col-span-4" : ""}`}>
              <button type="button" disabled={on || out || won} onClick={() => tap(s)} className={`lift relative flex h-full w-full flex-col rounded-2xl border-2 border-ink p-3 text-left sm:p-4 ${on ? "bg-desk" : out ? "bg-[#7fdfae]" : "bg-white"}`}>
                <Avatar name={s.name} size={44} mood={on ? "confused" : out || won ? "happy" : "neutral"} />
                <b className="block pt-1">{s.name}</b>
                <span className="hand-neat block leading-snug">{mathText(s.line)}</span>
                {(on || out) && <span className="absolute top-3 right-3">{on ? <span className="tick-in grid size-7 place-items-center rounded-full bg-ink text-white"><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden><path d="M5 13l5 5L19 7" /></svg></span> : <Tick ok />}</span>}
              </button>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
