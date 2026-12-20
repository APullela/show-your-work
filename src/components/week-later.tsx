"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { post } from "@/lib/client";
import { whyOf } from "@/lib/later";
import type { Later, Personality } from "@/lib/types";
import { WorkSheet } from "./work-sheet";

/** A desk calendar, with the days of the week to come. Its pages fly off while the new question is being written. */
export function Calendar({ running, done }: { running: boolean; done: boolean }) {
  const still = useReducedMotion();
  const [day, setDay] = useState(1);
  useEffect(() => {
    if (!running || still) return;
    const timer = setInterval(() => setDay((d) => (d % 7) + 1), 420);
    return () => clearInterval(timer);
  }, [running, still]);
  const shown = done ? 7 : day;
  return (
    <span aria-hidden className="relative block h-19 w-17 shrink-0 rounded-xl border-2 border-ink bg-white">
      <span className="absolute inset-x-0 top-0 grid h-6 place-items-center rounded-t-[10px] bg-pen text-sm font-bold text-white">Day</span>
      <AnimatePresence initial={false}>
        <motion.span key={shown} className="absolute inset-x-0 top-6 bottom-0 grid place-items-center rounded-b-[10px] bg-white font-display text-3xl font-extrabold" exit={still ? { opacity: 0 } : { y: -26, x: 22, rotate: 28, opacity: 0, zIndex: 1 }} transition={{ duration: 0.32, ease: "easeIn" }}>{shown}</motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Meets the student again with a new question on the same idea. It shows whether the feedback lasted, and never changes the score. */
export function WeekLater({ attemptId, name, personality, isCode }: { attemptId: string; name: string; personality: Personality; isCode: boolean }) {
  const [busy, setBusy] = useState(false);
  const [later, setLater] = useState<Later | null>(null);
  const [error, setError] = useState("");
  const stuck = later?.outcome === "stuck";
  return (
    <section className={`rounded-2xl border-2 border-ink p-4 transition-colors sm:p-5 ${later ? (stuck ? "bg-[#7fdfae]" : "bg-[#ffab73]") : "bg-[#c0aaff]"}`}>
      <div className="flex items-center gap-4">
        <Calendar running={busy} done={Boolean(later)} />
        <div>
          <h2 className="text-xl font-bold">{later ? (stuck ? "One week later: it stuck" : "One week later: it's back") : "Did it stick?"}</h2>
          <p className="pt-0.5 leading-snug">{later ? whyOf(later.outcome, name) : `Give ${name} a new question on the same idea, a week from now.`}</p>
        </div>
      </div>
      {later ? (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="pt-4">
          <WorkSheet studentName={name} personality={personality} prompt={later.prompt} lines={later.lines} isCode={isCode} mood={stuck ? "happy" : "neutral"} result={{ wrongLine: later.wrongLine, correction: later.correction }} />
        </motion.div>
      ) : (
        <button className="btn btn-quiet mt-4 w-full" disabled={busy} aria-busy={busy} onClick={async () => {
          setBusy(true);
          setError("");
          try {
            setLater(await post<Later>(`/api/attempts/${attemptId}/later`));
          } catch (e) {
            setError((e as Error).message);
          }
          setBusy(false);
        }}>{busy ? "A week goes by…" : "Skip ahead one week"}</button>
      )}
      {error && <p role="alert" className="pt-3 font-bold">{error}</p>}
    </section>
  );
}
