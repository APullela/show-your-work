"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { CATEGORY_COLOR } from "@/lib/looks";
import { useStart } from "@/lib/use-start";
import { BusyButton } from "./busy-button";
import { PrintButton } from "./print-button";

type Unit = { number: number; title: string; summary: string; mistakes: string[] };
type Course = { id: string; name: string; category: string; units: Unit[] };
const MOST = 24;

/** The text with the searched words marked. */
function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return text;
  const parts = text.split(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi"));
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded bg-desk px-0.5 text-ink">{p}</mark> : p));
}

/** Splits the units into two columns of about the same height, in reading order. */
function halves<T extends { mistakes: string[] }>(units: T[]): T[][] {
  const tall = (list: T[]) => list.reduce((sum, u) => sum + u.mistakes.length + 3, 0);
  const half = tall(units) / 2;
  let cut = 0;
  while (cut < units.length && tall(units.slice(0, cut + 1)) - half <= half - tall(units.slice(0, cut))) cut++;
  return [units.slice(0, cut), units.slice(cut)].filter((list) => list.length);
}

export function MistakeFinder({ courses, first, record, signedIn }: { courses: Course[]; first: string; record: Record<string, { met: number; caught: number }>; signedIn: boolean }) {
  const [courseId, setCourseId] = useState(first);
  const [query, setQuery] = useState("");
  const { busy, error, start } = useStart(signedIn);
  const typed = useDeferredValue(query);
  const words = useMemo(() => typed.trim().toLowerCase().split(/\s+/).filter((w) => w.length > 1), [typed]);
  const total = useMemo(() => courses.reduce((n, c) => n + c.units.reduce((m, u) => m + u.mistakes.length, 0), 0), [courses]);

  // A search looks in every course. Without one, the page shows the chosen course.
  const found = useMemo(() => {
    if (!words.length) return courses.filter((c) => c.id === courseId).flatMap((course) => course.units.map((unit) => ({ course, unit, mistakes: unit.mistakes })));
    const has = (text: string) => words.every((w) => text.toLowerCase().includes(w));
    return courses.flatMap((course) => course.units.flatMap((unit) => {
      const mistakes = has(unit.title) ? unit.mistakes : unit.mistakes.filter(has);
      return mistakes.length ? [{ course, unit, mistakes }] : [];
    }));
  }, [courses, courseId, words]);
  const course = courses.find((c) => c.id === courseId)!;

  return (
    <>
      <div className="no-print">
        <h1 className="text-4xl font-bold sm:text-5xl">Mistakes to expect</h1>
        <p className="max-w-2xl pt-4 text-lg">Teaching a unit soon? See what students often get wrong in it, then practice with one of them. {total.toLocaleString("en-US")} mistakes in {courses.length} courses.</p>
        <div className="grid gap-4 pt-7 md:grid-cols-2">
          <label className="block"><span className="block pb-1 font-bold">Course</span>
            <select className="field text-lg" value={courseId} onChange={(e) => { setCourseId(e.target.value); setQuery(""); }}>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label className="block"><span className="block pb-1 font-bold">Or search every course</span>
            <input type="search" className="field text-lg" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “slope” or “gravity”" />
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-9">
        <h2 className="text-2xl font-bold" aria-live="polite">{words.length ? (found.length ? `${found.length} ${found.length === 1 ? "unit" : "units"} with “${typed.trim()}”` : `Nothing matches “${typed.trim()}”. Try one shorter word.`) : course.name}</h2>
        {found.length > 0 && <span className="no-print"><PrintButton /></span>}
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
      {/* Two real columns. With CSS columns, Safari loses the buttons in the second one. */}
      <div className="grid items-start gap-x-6 pt-5 md:grid-cols-2">
      {halves(found.slice(0, MOST)).map((half, side) => <ul key={side} className="min-w-0">
        {half.map(({ course: c, unit, mistakes }) => {
          const key = `${c.id} ${unit.number}`;
          return (
            <li key={key} className="break-inside-avoid pb-6">
              {/* An index card, with a stripe in the subject's color */}
              <div className="index-card print:border print:border-ink print:shadow-none" style={{ "--c": CATEGORY_COLOR[c.category] } as React.CSSProperties}>
              <div className="index-card-head">
                {words.length > 0 && <p className="text-base">{c.name}</p>}
                <h3 className="text-xl leading-snug font-bold"><Marked text={unit.title} words={words} /></h3>
              </div>
              <ul className="index-card-lines px-5">
                {mistakes.map((m) => {
                  const r = record[`${c.id} ${m}`];
                  return (
                    <li key={m} className="flex gap-3 py-3 leading-snug">
                      <svg aria-hidden viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 text-pen" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M3.2 3.6c3.4 2.6 6.4 5.6 9.4 9" /><path d="M12.4 3c-3 3-6.2 6.4-9 10" /></svg>
                      <span>
                      <Marked text={m} words={words} />
                      {r && <span className={`mt-1.5 block w-fit rounded-full px-2.5 text-base font-bold ${r.caught === r.met ? "bg-[#7fdfae]" : "bg-[#ffab73]"}`}>{r.caught === r.met ? (r.met === 1 ? "You caught this" : `You caught this ${r.met} times`) : r.caught ? `Caught ${r.caught} of ${r.met} times` : "Not caught yet"}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="no-print px-5 pt-1 pb-5"><BusyButton quiet busy={busy === key} disabled={busy !== null} onClick={() => start({ courseId: c.id, unitNumber: unit.number }, key)}>Practice this unit</BusyButton></div>
              </div>
            </li>
          );
        })}
      </ul>)}
      </div>
      {found.length > MOST && <p className="font-bold">Showing the first {MOST}. Add another word to narrow it down.</p>}
    </>
  );
}
