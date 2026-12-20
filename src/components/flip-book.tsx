"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useEffectEvent, useState } from "react";
import type { Entry } from "@/lib/notebook";
import { listNames } from "@/lib/names";
import { Avatar } from "./avatar";

type Page = Entry & { context: string; course: string; isCode: boolean };

function Left({ page }: { page: Page }) {
  return (
    <div className="book-page book-left">
      <p className="text-base text-soft">{page.context}</p>
      <div className="flex items-center gap-3 pt-4"><span className="flex shrink-0 -space-x-5">{page.students.map((n) => <Avatar key={n} name={n} size={52} mood="confused" />)}</span><p><b>{listNames(page.students)}</b><span className="block text-base leading-snug text-soft">{page.prompt}</span></p></div>
      <p className="pt-6 text-base font-bold">Line {page.lineNumber} of {page.students.length > 1 ? `${page.students[0]}’s` : "their"} work</p>
      <p className={`mt-2 rounded-lg bg-penwash px-4 py-3 leading-snug ${page.isCode ? "hand-code" : "hand-quick text-xl"}`}>{page.line}</p>
      {page.correction && <><p className="pt-5 text-base font-bold">What&apos;s right</p><p className={`mt-2 rounded-lg bg-goodwash px-4 py-3 leading-snug ${page.isCode ? "hand-code" : "hand-quick text-xl"}`}>{page.correction}</p></>}
    </div>
  );
}

function Right({ page, number, total }: { page: Page; number: number; total: number }) {
  return (
    <div className="book-page book-right">
      <h2 className="text-2xl font-bold"><span className="marker">{page.misconception}</span></h2>
      <p className="pt-4">{page.explanation}</p>
      {page.feedback && (
        <div className="pt-5">
          <p className="text-base font-bold">What you wrote back{page.goals !== null && ` (${page.goals} of 4 goals)`}</p>
          <p className="hand-neat pt-1 text-xl leading-snug wrap-anywhere">{page.feedback}</p>
        </div>
      )}
      <p className="mt-auto flex justify-between gap-4 pt-5 text-base text-soft"><span>{page.times > 1 && `Met ${page.times} times`}</span><span>{number} of {total}</span></p>
    </div>
  );
}

/** A notebook whose pages really turn. The leaf carries this spread's right page and the next one's left page. */
export function FlipBook({ pages, sample = false }: { pages: Page[]; sample?: boolean }) {
  const still = useReducedMotion();
  const [course, setCourse] = useState("");
  const [at, setAt] = useState(0);
  const [to, setTo] = useState<number | null>(null);
  const courses = [...new Set(pages.map((p) => p.course))];
  const list = course ? pages.filter((p) => p.course === course) : pages;

  const turn = (next: number) => {
    if (to !== null || next < 0 || next >= list.length) return;
    if (still || window.innerWidth < 900) setAt(next);
    else setTo(next);
  };
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // On the front page the arrow keys belong to the page itself.
    if (sample) return;
    if ((e.target as Element).closest?.("select, input, textarea")) return;
    if (e.key === "ArrowRight") turn(at + 1);
    if (e.key === "ArrowLeft") turn(at - 1);
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  const forward = to !== null && to > at;
  const [low, high] = to === null ? [at, at] : [Math.min(at, to), Math.max(at, to)];

  return (
    <div className="no-print">
      {!sample && courses.length > 1 && (
        <select aria-label="Course" value={course} onChange={(e) => { setCourse(e.target.value); setAt(0); setTo(null); }} className="field mb-6 max-w-sm">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c}>{c}</option>)}
        </select>
      )}
      <div className="book" aria-live="polite">
        <Left page={list[low]} />
        <Right page={list[high]} number={high + 1} total={list.length} />
        {to !== null && (
          <motion.div
            key={`${at}-${to}`}
            aria-hidden
            className="book-leaf"
            initial={{ rotateY: forward ? 0 : -180 }}
            animate={{ rotateY: forward ? -180 : 0 }}
            transition={{ duration: 0.75, ease: [0.45, 0.05, 0.3, 1] }}
            onAnimationComplete={() => { setAt(to); setTo(null); }}
          >
            <div className="book-face"><Right page={list[low]} number={low + 1} total={list.length} /></div>
            <div className="book-face book-face-back"><Left page={list[high]} /></div>
          </motion.div>
        )}
      </div>
      <div className="flex items-center justify-center gap-4 pt-7">
        <button className="btn btn-quiet" disabled={at === 0} onClick={() => turn(at - 1)}>Back</button>
        <button className="btn" disabled={at === list.length - 1} onClick={() => turn(at + 1)}>Turn the page</button>
      </div>
    </div>
  );
}
