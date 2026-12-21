"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { CATEGORY_COLOR, COURSE_SIGN } from "@/lib/looks";
import { useStart } from "@/lib/use-start";
import { BusyButton } from "./busy-button";
import { Tilt } from "./effects";
import { ModeSwitch } from "./mode-switch";
import { useSubjectFilter } from "./subject-filter";

type Course = {
  id: string; name: string; category: string; unitLabel: string;
  units: { number: number; title: string; summary: string; examWeight: string | null }[];
};

export function CoursePicker({ courses, today, signedIn }: { courses: Course[]; today: React.ReactNode; signedIn: boolean }) {
  const { busy, error, start } = useStart(signedIn);
  const [course, setCourse] = useState<Course | null>(null);
  const [unit, setUnit] = useState<number | null>(null);

  const { shown, search, pills, none } = useSubjectFilter(courses);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!course ? (
        <motion.div key="course" exit={{ opacity: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
          <ModeSwitch mode="one" />
          {today}
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5"><h1 className="text-5xl font-bold">What do you teach?</h1>{search}</div>
          {pills}
          <ul className="grid grid-cols-2 gap-x-3 gap-y-7 pt-9 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4">
            {shown.map((c, i) => (
                <motion.li key={c.id} layout="position" transition={{ duration: 0.25 }}>
                  {/* Each course is a file folder. Its tab sits left, middle or right like third-cut folders, and a worksheet slides up out of it when you point at it. */}
                  <Tilt className="folder h-full">
                    <span className="folder-tab" style={{ background: CATEGORY_COLOR[c.category], left: `${(i % 3) * 31}%` }} aria-hidden />
                    <span className="folder-paper" aria-hidden />
                    <button onClick={() => { setCourse(c); setUnit(null); window.scrollTo({ top: 0 }); }} className={`group relative z-[1] flex h-full min-h-44 w-full flex-col justify-between gap-4 rounded-2xl border-2 border-ink raised p-4 text-left sm:p-5 ${["rounded-tl-sm", "", "rounded-tr-sm"][i % 3]}`} style={{ background: CATEGORY_COLOR[c.category] }}>
                      <span className="origin-left font-display text-5xl leading-none font-extrabold whitespace-nowrap transition-transform duration-300 ease-out group-hover:scale-115 group-hover:-rotate-4" aria-hidden>{COURSE_SIGN[c.id]}</span>
                      <b className="leading-tight">{c.name}</b>
                    </button>
                  </Tilt>
                </motion.li>
            ))}
          </ul>
          {none}
        </motion.div>
      ) : (
        <motion.div key="unit" className="mx-auto max-w-3xl rounded-3xl border-2 border-ink bg-white px-4 pt-4 shadow-[-6px_6px_0_var(--color-ink)] sm:px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-3">
            <button className="link py-2" onClick={() => setCourse(null)}>Change course</button>
            <Link href={`/mistakes?course=${course.id}`} className="link py-2">Mistakes to expect</Link>
          </div>
          <motion.div initial={{ scale: 0.94, y: 14 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 24 }} className="my-4 flex items-center justify-between gap-6 rounded-2xl p-6" style={{ background: CATEGORY_COLOR[course.category] }}>
            <h1 className="text-4xl font-bold">{course.name}</h1>
            <span className="font-display text-6xl leading-none font-extrabold whitespace-nowrap max-sm:hidden" aria-hidden>{COURSE_SIGN[course.id]}</span>
          </motion.div>
          <fieldset>
            <legend className="pb-3 text-xl font-bold">What should we work on?</legend>
            <Choice checked={unit === null} onChange={() => setUnit(null)} title="Whole course" text="Focuses on your weak spots as it learns them" />
            {course.units.map((u) => (
              <Choice key={u.number} checked={unit === u.number} onChange={() => setUnit(u.number)} title={u.title.startsWith("Period") ? u.title : `${u.number}. ${u.title}`} text={u.summary} weight={u.examWeight} />
            ))}
          </fieldset>
          <div className="sticky bottom-0 bg-white py-4">
            {error && <p role="alert" className="mb-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
            <BusyButton busy={busy !== null} onClick={() => start({ courseId: course.id, unitNumber: unit })} className="w-full text-lg">Start 5 questions</BusyButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** `weight` is the unit's share of the AP exam, like "8-11%", when College Board lists one. */
function Choice({ checked, onChange, title, text, weight }: { checked: boolean; onChange: () => void; title: string; text: string; weight?: string | null }) {
  return (
    <label className="relative my-2 block rounded-xl border-2 border-ink px-4 py-3 transition-colors hover:bg-mark has-focus-visible:outline-3 has-focus-visible:outline-[#3346d3]">
      {checked && <motion.span layoutId="choice" className="absolute inset-0 rounded-[10px] bg-desk" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
      <input type="radio" name="unit" checked={checked} onChange={onChange} className="sr-only" />
      {/* The unit's share of the exam sits in the corner, or under the summary on a phone */}
      {weight && <span className="relative float-right mt-0.5 ml-3 rounded-full border-2 border-ink/25 bg-white/70 px-2.5 text-sm font-bold whitespace-nowrap max-sm:hidden">{weight} of the exam</span>}
      <span className="relative block font-bold">{title}</span>
      <span className={`relative block text-base ${checked ? "" : "text-soft"}`}>{text}</span>
      {weight && <span className="relative mt-1.5 block w-fit rounded-full border-2 border-ink/25 bg-white/70 px-2.5 text-sm font-bold sm:hidden">{weight} of the exam</span>}
    </label>
  );
}
