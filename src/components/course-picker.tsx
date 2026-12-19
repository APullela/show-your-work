"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { post } from "@/lib/client";
import { BusyButton } from "./busy-button";

type Course = {
  id: string; name: string; category: string; unitLabel: string; ready: boolean;
  units: { number: number; title: string; summary: string }[];
};

export function CoursePicker({ courses, aiEnabled }: { courses: Course[]; aiEnabled: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [course, setCourse] = useState<Course | null>(null);
  const [unit, setUnit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return courses.filter((c) => c.ready);
    return courses.filter((c) => words.every((w) => `${c.name} ${c.category}`.toLowerCase().includes(w)));
  }, [courses, query]);

  async function start() {
    setBusy(true);
    setError("");
    try {
      const { id } = await post<{ id: string }>("/api/practice", { courseId: course!.id, unitNumber: unit });
      router.push(`/practice/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!course ? (
        <motion.div key="course" exit={{ opacity: 0, x: -24 }} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
          <h1 className="text-4xl font-bold">What do you teach?</h1>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search all 42 AP courses" aria-label="Search courses" className="field mt-6 text-lg" />
          <ul className="pt-4">
            {shown.map((c) => {
              const off = !c.ready && !aiEnabled;
              return (
                <li key={c.id} className="border-b-2 border-line">
                  <button disabled={off} onClick={() => { setCourse(c); setUnit(null); }} className="group flex min-h-16 w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left hover:bg-mark disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-transparent">
                    <span><b className="text-lg">{c.name}</b><span className="block text-base text-soft">{off ? "Needs AI, which isn't set up here yet" : c.category}</span></span>
                    <Arrow />
                  </button>
                </li>
              );
            })}
          </ul>
          {shown.length === 0 && <p className="pt-6 text-soft">No course matches “{query}”. Try a subject, like “history”.</p>}
        </motion.div>
      ) : (
        <motion.div key="unit" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.18 }}>
          <button className="link py-2" onClick={() => setCourse(null)}>Change course</button>
          <h1 className="pt-3 pb-5 text-4xl font-bold">{course.name}</h1>
          <fieldset>
            <legend className="pb-3 text-xl font-bold">What should we work on?</legend>
            <Choice checked={unit === null} onChange={() => setUnit(null)} title="Whole course" text="Focuses on your weak spots as it learns them" />
            {course.units.map((u) => (
              <Choice key={u.number} checked={unit === u.number} onChange={() => setUnit(u.number)} title={u.title.startsWith("Period") ? u.title : `${u.number}. ${u.title}`} text={u.summary} />
            ))}
          </fieldset>
          <div className="sticky bottom-0 bg-white py-4">
            {error && <p role="alert" className="mb-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
            <BusyButton busy={busy} onClick={start} className="w-full text-lg">Start 5 questions</BusyButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Choice({ checked, onChange, title, text }: { checked: boolean; onChange: () => void; title: string; text: string }) {
  return (
    <label className="relative block cursor-pointer rounded-xl px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-[#3b5bdb]">
      {checked && <motion.span layoutId="choice" className="absolute inset-0 rounded-xl bg-desk" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
      <input type="radio" name="unit" checked={checked} onChange={onChange} className="sr-only" />
      <span className="relative block font-bold">{title}</span>
      <span className={`relative block text-base ${checked ? "" : "text-soft"}`}>{text}</span>
    </label>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 transition-transform group-hover:translate-x-1"><path d="M9 5l7 7-7 7" /></svg>
);
