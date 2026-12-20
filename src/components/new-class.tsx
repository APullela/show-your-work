"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NEEDS_ACCOUNT } from "@/lib/access";
import { post, PostError } from "@/lib/client";
import { BusyButton } from "./busy-button";

function useNewClass() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ text: string; account: boolean } | null>(null);
  const open = async (courseId: string, fresh: boolean) => {
    setBusy(true);
    setProblem(null);
    try {
      router.push(`/class/${(await post<{ id: string }>("/api/class/new", { courseId, fresh })).id}`);
    } catch (e) {
      setProblem({ text: (e as Error).message, account: e instanceof PostError && e.code === NEEDS_ACCOUNT });
      setBusy(false);
    }
  };
  const note = (
    <div aria-live="polite">
      {busy && <p className="pt-3 text-base text-soft">Getting your class ready. A new one can take up to a minute.</p>}
      {problem && <p className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold">{problem.text} {problem.account && <Link href="/login?save=1&next=/class" className="link">Create a free account</Link>}</p>}
    </div>
  );
  return { busy, open, note };
}

/** After one class: the next one in the same course, written by AI once the handwritten ones run out. */
export function AnotherClass({ courseId, courseName }: { courseId: string; courseName: string }) {
  const { busy, open, note } = useNewClass();
  return (
    <div>
      <BusyButton busy={busy} className="w-full text-lg" onClick={() => open(courseId, false)}>Another {courseName} class</BusyButton>
      {note}
    </div>
  );
}

/** Pick any course, and AI writes a class for it. */
export function WriteClass({ groups, isGuest }: { groups: [category: string, courses: { id: string; name: string }[]][]; isGuest: boolean }) {
  const { busy, open, note } = useNewClass();
  const [courseId, setCourseId] = useState("");
  return (
    <section className="mt-8 pop-card bg-white">
      <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h2 className="text-2xl font-bold">Get a brand new class</h2>
          <p className="pt-2 text-soft">AI writes five new students for any course. A second check makes sure the answer key is right.</p>
        </div>
        {isGuest ? (
          <Link href="/login?save=1&next=/class" className="btn lg:justify-self-end">Create a free account to use this</Link>
        ) : (
          <form className="flex gap-3 max-sm:flex-col" onSubmit={(e) => { e.preventDefault(); void open(courseId, true); }}>
            <select aria-label="Course" required value={courseId} disabled={busy} onChange={(e) => setCourseId(e.target.value)} className="field min-w-0 grow">
              <option value="" disabled>Pick a course</option>
              {groups.map(([category, courses]) => <optgroup key={category} label={category}>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
            </select>
            <BusyButton busy={busy} disabled={!courseId} className="shrink-0">Write a class</BusyButton>
          </form>
        )}
      </div>
      {note}
    </section>
  );
}
