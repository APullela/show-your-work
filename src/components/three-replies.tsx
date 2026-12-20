"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Mood } from "@/lib/types";
import { Avatar } from "./avatar";
import { LABELS, Tick } from "./coaching-card";
import { LiquidHeart } from "./effects";

const REPLIES: { say: string; answer: string; mood: Mood; after: string; met: [boolean, boolean, boolean, boolean] }[] = [
  { say: "That's wrong. The answer is 30x(3x² + 1)⁴.", answer: "Oh. Okay, I'll write that down.", mood: "neutral", after: "Jordan has the answer, but will make the same mistake on the next one.", met: [false, false, false, false] },
  { say: "Good try, Jordan! Check your work.", answer: "I did check it. Which part is wrong?", mood: "confused", after: "It's kind, but Jordan doesn't know where to look.", met: [true, false, false, true] },
  { say: "Your power step is great. In line 3, what does 3x² + 1 do when x changes?", answer: "It changes too. So I need its derivative. Times 6x!", mood: "happy", after: "Jordan fixed it, and you never gave the answer away.", met: [true, true, true, true] },
];

/** Three ways to answer the same student, and what each one does. Written by hand, so it's instant. */
export function ThreeReplies() {
  const still = useReducedMotion();
  const [picked, setPicked] = useState<number | null>(null);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(timer);
  }, [typing, picked]);
  const reply = picked === null ? null : REPLIES[picked];
  const shown = reply && !typing ? reply : null;

  return (
    <div className="grid items-stretch gap-x-12 gap-y-8 pt-9 lg:grid-cols-2">
      <div>
        <div className="sheet py-4!">
          <p className="text-soft">Jordan&apos;s line 3</p>
          <p className="hand-neat pt-1 text-2xl">dy/dx = 5(3x² + 1)⁴</p>
        </div>
        <p className="pt-6 pb-3 text-lg font-bold">What would you say?</p>
        <ul className="space-y-3">
          {REPLIES.map((r, i) => (
            <li key={r.say}>
              <button aria-pressed={picked === i} onClick={() => { setPicked(i); setTyping(!still); }} className={`lift w-full rounded-2xl border-2 border-ink px-5 py-3.5 text-left text-lg leading-snug ${picked === i ? "bg-ink text-white" : "bg-white"}`}>{r.say}</button>
            </li>
          ))}
        </ul>
      </div>
      <div className="pop-card flex min-h-[23rem] flex-col bg-white" aria-live="polite">
        <div className="flex items-end gap-4">
          <motion.span key={shown?.mood ?? "waiting"} initial={still ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}><Avatar name="Jordan" mood={shown?.mood ?? "neutral"} size={92} /></motion.span>
          <p className="mb-2 min-h-13 rounded-2xl rounded-bl-sm border-2 border-ink bg-mark px-4 py-2.5 text-lg leading-snug">
            {reply && typing ? <span className="flex h-7 items-center gap-1.5" aria-label="Jordan is thinking">{[0, 1, 2].map((d) => <span key={d} className="size-2.5 animate-bounce rounded-full bg-ink/60" style={{ animationDelay: `${d * 0.12}s` }} />)}</span> : shown ? shown.answer : "I'm done! Is it right?"}
          </p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {shown ? (
            <motion.div key={picked} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <div className="flex items-center gap-3 pt-5 pb-4"><LiquidHeart met={shown.met.filter(Boolean).length} /><p className="text-lg leading-snug font-bold">{shown.after}</p></div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {Object.values(LABELS).map(([label], i) => <li key={label} className="flex items-center gap-3"><Tick ok={shown.met[i]} />{label}</li>)}
              </ul>
            </motion.div>
          ) : !reply && (
            <motion.p key="start" exit={{ opacity: 0 }} transition={{ duration: 0.1 }} className="my-auto text-center text-lg text-soft">Pick a reply to see what Jordan does with it.</motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
