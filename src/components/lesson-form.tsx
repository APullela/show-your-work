"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "@/lib/client";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { Scribble } from "./scribble";
import { WorkSheet } from "./work-sheet";

type Course = { id: string; name: string; category: string; units: { number: number; title: string }[] };
type Lesson = { courseId: string; unitNumber: number; question: string; context: string; students: string[] };

/** One tap fills in the whole form, for anyone who just wants to see it work. */
const EXAMPLES = [
  { question: "Solve 2(x + 3) = 14.", courseId: "algebra-1", unit: "1" },
  { question: "Why do giraffes have long necks?", courseId: "ap-biology", unit: "7" },
  { question: "Why did Southern states leave the Union in 1860 and 1861?", courseId: "ap-united-states-history", unit: "5" },
];

function useLesson() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const start = async (courseId: string, unitNumber: number, question: string) => {
    setBusy(question);
    setError("");
    try {
      router.push(`/practice/${(await post<{ id: string }>("/api/lesson", { courseId, unitNumber, question })).id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };
  return { busy, error, start };
}

/** A teacher's own question goes in, and a student who gets it wrong comes out. */
export function LessonForm({ courses, lessons, recent }: { courses: Course[]; lessons: Lesson[]; recent?: string }) {
  const { busy, error, start } = useLesson();
  const [courseId, setCourseId] = useState(recent ?? "");
  const [unit, setUnit] = useState("");
  const [question, setQuestion] = useState("");
  const units = courses.find((c) => c.id === courseId)?.units ?? [];
  return (
    <>
      <div className="grid items-start gap-8 pt-8 lg:grid-cols-[1.25fr_1fr]">
        <form className="pop-card bg-white sm:p-7" onSubmit={(e) => { e.preventDefault(); void start(courseId, Number(unit), question.trim()); }}>
          <label className="block">
            <span className="block pb-2 text-2xl font-bold">A question from your lesson</span>
            <textarea required minLength={8} maxLength={400} rows={4} value={question} disabled={busy !== null} onChange={(e) => setQuestion(e.target.value)} placeholder="Type or paste one question with a clear answer" className="field resize-y text-lg" />
          </label>
          {!question && (
            <div className="flex flex-wrap items-center gap-2 pt-3" role="group" aria-label="Examples">
              <span className="w-full text-base text-soft">Or try one of these</span>
              {EXAMPLES.map((e) => (
                <button key={e.question} type="button" className="min-h-11 rounded-full border-2 border-ink bg-white px-4 py-1.5 text-left text-base leading-snug font-bold hover:bg-mark" onClick={() => { setQuestion(e.question); setCourseId(e.courseId); setUnit(e.unit); }}>{e.question}</button>
              ))}
            </div>
          )}
          <div className="grid gap-4 pt-4 sm:grid-cols-2">
            <label className="block min-w-0">
              <span className="block pb-1 font-bold">Course</span>
              <select required value={courseId} disabled={busy !== null} onChange={(e) => { setCourseId(e.target.value); setUnit(""); }} className="field">
                <option value="" disabled>Pick a course</option>
                {[...Map.groupBy(courses, (c) => c.category)].map(([category, all]) => <optgroup key={category} label={category}>{all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
              </select>
            </label>
            <label className="block min-w-0">
              <span className="block pb-1 font-bold">Unit</span>
              <select required value={unit} disabled={busy !== null || !courseId} onChange={(e) => setUnit(e.target.value)} className="field">
                <option value="" disabled>Pick a unit</option>
                {units.map((u) => <option key={u.number} value={u.number}>{u.number}. {u.title}</option>)}
              </select>
            </label>
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
          <BusyButton busy={busy !== null} disabled={question.trim().length < 8 || !unit} className="mt-5 w-full text-lg">Hand it to a student</BusyButton>
          <p className="pt-3 text-base text-soft">Only you will see this question. Please leave out real students&apos; names.</p>
        </form>
        <div className="sheet relative" aria-hidden={!busy} role={busy ? "status" : undefined}>
          <svg viewBox="0 0 24 60" className="pointer-events-none absolute -top-5 right-10 h-16 w-6 rotate-6" fill="none" stroke="#6b7089" strokeWidth="3" strokeLinecap="round"><path d="M8 18V8a4 4 0 0 1 8 0v38a7 7 0 0 1-14 0V14" /></svg>
          {busy ? (
            <>
              <p className="pb-2 text-lg leading-snug font-bold wrap-anywhere">{busy}</p>
              <Scribble />
              <p className="pt-5 text-soft">A student is working on it. This can take up to a minute.</p>
            </>
          ) : (
            <>
              <p className={`pb-3 text-lg leading-snug font-bold wrap-anywhere ${question ? "" : "text-soft"}`}>{question || "Your question goes here"}</p>
              {[78, 64, 86, 52].map((w) => <div key={w} className="flex min-h-13 items-center border-b-2 border-rule"><span className="h-3 rounded bg-line" style={{ width: `${w}%` }} /></div>)}
            </>
          )}
        </div>
      </div>
      {lessons.length > 0 && (
        <section className="pt-14">
          <h2 className="text-3xl font-bold">Your questions</h2>
          <ul className="grid items-start gap-5 pt-6 lg:grid-cols-2">
            {lessons.map((l) => (
              <li key={l.question} className="pop-card bg-white">
                <p className="text-base text-soft">{l.context}</p>
                <p className="pt-1 text-xl leading-snug font-bold wrap-anywhere">{l.question}</p>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-5">
                  <span className="flex items-center gap-3"><span className="flex -space-x-2" aria-hidden>{l.students.slice(0, 5).map((n, i) => <span key={i} className="rounded-full border-2 border-white"><Avatar name={n} size={40} /></span>)}</span>{l.students.length} {l.students.length === 1 ? "student" : "students"} so far</span>
                  <BusyButton quiet busy={busy === l.question} disabled={busy !== null} onClick={() => start(l.courseId, l.unitNumber, l.question)}>Send another student</BusyButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function LessonNeedsAccount() {
  return (
    <div className="grid items-start gap-x-14 gap-y-10 pt-8 lg:grid-cols-2">
      <div className="pop-card bg-white">
        <h2 className="text-2xl font-bold">Try it with your question</h2>
        <p className="pt-2 text-lg">This comes with a free account, so your questions stay saved and private.</p>
        <Link href="/login?save=1&next=/my-lesson" className="btn mt-6">Create a free account</Link>
      </div>
      <section>
        <h2 className="pb-3 text-2xl font-bold">What you&apos;d get back</h2>
        <WorkSheet
          studentName="Theo" personality="rushed" prompt={EXAMPLES[0].question} isCode={false}
          lines={["2 times the parentheses is 2x + 3.", "So 2x + 3 = 14, and 2x = 11.", "x = 5.5"]}
          result={{ wrongLine: 0, correction: "2(x + 3) = 2x + 6, so x = 4." }}
        />
        <p className="pt-4">You&apos;d find that line yourself, then tell Theo what to look at.</p>
      </section>
    </div>
  );
}
