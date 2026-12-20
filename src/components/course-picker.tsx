"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { post } from "@/lib/client";
import { CATEGORY_COLOR, COURSE_SIGN } from "@/lib/looks";
import { BusyButton } from "./busy-button";
import { Tilt } from "./effects";
import { ModeSwitch } from "./mode-switch";

type Course = {
  id: string; name: string; category: string; unitLabel: string;
  units: { number: number; title: string; summary: string }[];
};

const SHORT: Record<string, string> = {
  "AP Capstone": "Capstone",
  "AP Career Kickstart": "Career",
  "History and Social Sciences": "History",
  "Math and Computer Science": "Math and CS",
  "World Languages and Cultures": "Languages",
};

export function CoursePicker({ courses, today }: { courses: Course[]; today: React.ReactNode }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [course, setCourse] = useState<Course | null>(null);
  const [unit, setUnit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return courses.filter(
      (c) => (category === "All" || c.category === category) && words.every((w) => `${c.name} ${c.category}`.toLowerCase().includes(w)),
    );
  }, [courses, query, category]);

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
        <motion.div key="course" exit={{ opacity: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
          <ModeSwitch mode="one" />
          {today}
          <h1 className="text-5xl font-bold">What do you teach?</h1>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search all 42 AP courses" aria-label="Search courses" className="field mt-6 max-w-sm text-lg transition-[max-width] duration-300 ease-out focus:max-w-2xl" />
          <div className="flex flex-wrap gap-2 pt-5" role="group" aria-label="Filter by subject">
            {["All", ...new Set(courses.map((c) => c.category))].map((name) => (
              <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)} className="relative min-h-11 rounded-full border-2 border-ink bg-white px-4 font-bold">
                {category === name && <motion.span layoutId="subject" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className={`relative transition-colors ${category === name ? "text-white" : ""}`}>{SHORT[name] ?? name}</span>
              </button>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-3 pt-6 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {shown.map((c) => (
                <motion.li key={c.id} layout="position" transition={{ duration: 0.25 }}>
                  <Tilt className="h-full">
                    <button onClick={() => { setCourse(c); setUnit(null); window.scrollTo({ top: 0 }); }} className="group flex h-full min-h-44 w-full flex-col justify-between gap-4 rounded-2xl border-2 border-ink lift p-4 text-left sm:p-5" style={{ background: CATEGORY_COLOR[c.category] }}>
                      <span className="origin-left font-display text-5xl leading-none font-extrabold whitespace-nowrap transition-transform duration-300 ease-out group-hover:scale-115 group-hover:-rotate-4" aria-hidden>{COURSE_SIGN[c.id]}</span>
                      <b className="leading-tight">{c.name}</b>
                    </button>
                  </Tilt>
                </motion.li>
            ))}
          </ul>
          {shown.length === 0 && <p className="pt-6 text-soft">No course matches “{query}”. Try a subject, like “history”.</p>}
        </motion.div>
      ) : (
        <motion.div key="unit" className="mx-auto max-w-3xl rounded-3xl border-2 border-ink bg-white px-4 pt-4 shadow-[6px_6px_0_var(--color-ink)] sm:px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <button className="link py-2" onClick={() => setCourse(null)}>Change course</button>
          <motion.div initial={{ scale: 0.94, y: 14 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 24 }} className="my-4 flex items-center justify-between gap-6 rounded-2xl p-6" style={{ background: CATEGORY_COLOR[course.category] }}>
            <h1 className="text-4xl font-bold">{course.name}</h1>
            <span className="font-display text-6xl leading-none font-extrabold whitespace-nowrap max-sm:hidden" aria-hidden>{COURSE_SIGN[course.id]}</span>
          </motion.div>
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
    <label className="relative my-2 block rounded-xl border-2 border-ink px-4 py-3 transition-colors hover:bg-mark has-focus-visible:outline-3 has-focus-visible:outline-[#3346d3]">
      {checked && <motion.span layoutId="choice" className="absolute inset-0 rounded-[10px] bg-desk" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
      <input type="radio" name="unit" checked={checked} onChange={onChange} className="sr-only" />
      <span className="relative block font-bold">{title}</span>
      <span className={`relative block text-base ${checked ? "" : "text-soft"}`}>{text}</span>
    </label>
  );
}
