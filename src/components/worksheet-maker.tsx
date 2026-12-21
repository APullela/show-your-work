"use client";
import { mathText } from "@/lib/math-text";
import { useState } from "react";
import { Avatar } from "./avatar";
import { PrintButton } from "./print-button";

type Student = { id: string; course: string; name: string; prompt: string; lines: string[]; wrongLine: number | null; misconception: string | null; correction: string | null; explanation: string; isCode: boolean };
const MOST = 6;

export function WorksheetMaker({ students }: { students: Student[] }) {
  const courses = [...new Set(students.map((s) => s.course))];
  const [course, setCourse] = useState(courses[0]);
  const here = students.filter((s) => s.course === course);
  const [picked, setPicked] = useState(here.slice(0, 2).map((s) => s.id));
  const chosen = here.filter((s) => picked.includes(s.id));
  const blank = <span className="mt-7 block border-b-2 border-ink/40" />;

  return (
    <div className="grid items-start gap-8 pt-8 lg:grid-cols-[1fr_1.5fr] print:block print:p-0">
      <section className="no-print pop-card bg-white">
        {courses.length > 1 && (
          <label className="block pb-5">
            <span className="block pb-1 font-bold">Course</span>
            <select value={course} onChange={(e) => { setCourse(e.target.value); setPicked(students.filter((s) => s.course === e.target.value).slice(0, 2).map((s) => s.id)); }} className="field">{courses.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
        )}
        <fieldset>
          <legend className="pb-3 font-bold">Pick up to {MOST} students</legend>
          <ul className="max-h-96 space-y-2 overflow-y-auto p-1">
            {here.map((s) => {
              const on = picked.includes(s.id);
              return (
                <li key={s.id}>
                  <label className={`flex items-center gap-3 rounded-xl border-2 border-ink px-3 py-2.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-[#3346d3] ${on ? "bg-desk" : "hover:bg-mark"} ${!on && chosen.length >= MOST ? "opacity-50" : ""}`}>
                    <input type="checkbox" checked={on} disabled={!on && chosen.length >= MOST} onChange={() => setPicked(on ? picked.filter((id) => id !== s.id) : [...picked, s.id])} className="size-5 shrink-0 accent-ink" />
                    <Avatar name={s.name} size={36} />
                    <span className="min-w-0"><b>{s.name}</b><span className="block text-base leading-snug">{mathText(s.prompt)}</span></span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
        {chosen.length > 0 && <div className="pt-5"><PrintButton className="btn w-full" copier /></div>}
      </section>
      <div>
        <article className="rounded-lg bg-white p-6 shadow-xl sm:p-9 print:p-0 print:shadow-none" aria-label="Worksheet">
          <div className="flex flex-wrap justify-between gap-x-8 gap-y-3 border-b-2 border-ink pb-4">
            <h2 className="text-2xl font-bold">Find the mistake</h2>
            <p>Name <span className="inline-block w-44 border-b-2 border-ink/40" /></p>
            <p className="basis-full">These students are made up. Each one may have one mistake in their thinking, or none.</p>
          </div>
          {!chosen.length && <p className="py-10 text-soft">Pick a student to start.</p>}
          {chosen.map((s, n) => (
            <section key={s.id} className="break-inside-avoid pt-6">
              <p className="text-lg font-bold"><span className="mr-2">{n + 1}.</span>{s.name} was asked: <span className="whitespace-pre-line">{mathText(s.prompt)}</span></p>
              <ol className={`mt-3 rounded-lg border-2 border-ink/40 px-4 ${s.isCode ? "hand-code" : "hand-neat text-xl"}`}>
                {s.lines.map((l, i) => <li key={i} className="flex gap-3 border-b border-ink/20 py-2 last:border-0"><span className="w-5 shrink-0 font-sans text-base text-soft">{i + 1}</span><span className="whitespace-pre-wrap">{mathText(l)}</span></li>)}
              </ol>
              <div className="pt-4">Which line goes wrong, if any? <span className="inline-block w-20 border-b-2 border-ink/40" /></div>
              <div className="pt-3">What is {s.name} thinking? What would you ask them?{blank}{blank}</div>
            </section>
          ))}
        </article>
        {chosen.length > 0 && (
          <article className="mt-8 rounded-lg bg-white p-6 shadow-xl sm:p-9 print:mt-0 print:break-before-page print:p-0 print:shadow-none" aria-label="Answer key">
            <h2 className="border-b-2 border-ink pb-4 text-2xl font-bold">Answer key</h2>
            {chosen.map((s, n) => (
              <section key={s.id} className="break-inside-avoid pt-5">
                <p className="font-bold">{n + 1}. {s.name}: {s.wrongLine === null ? "no mistake" : `line ${s.wrongLine + 1}`}</p>
                {s.misconception && <p>{s.misconception}.</p>}
                {s.correction && <p><b>What&apos;s right:</b> {s.correction}</p>}
                <p className="text-soft">{s.explanation}</p>
              </section>
            ))}
          </article>
        )}
      </div>
    </div>
  );
}
