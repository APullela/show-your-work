import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ModeSwitch } from "@/components/mode-switch";
import { WriteClass } from "@/components/new-class";
import { requireTeacher } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai/client";
import { listClasses } from "@/lib/classroom";
import { courses } from "@/lib/courses";
import { CATEGORY_COLOR } from "@/lib/looks";

export const metadata: Metadata = { title: "Whole class" };

export default async function Classes() {
  const teacher = await requireTeacher();
  const cards = await listClasses(teacher.id);
  const groups = [...Map.groupBy(courses, (c) => c.category)].map(([category, all]): [string, { id: string; name: string }[]] => [category, all.map(({ id, name }) => ({ id, name }))]);
  return (
    <>
      <main className="under-nav dots grow bg-mark">
        <div className="wrap py-10 sm:py-14">
          <ModeSwitch mode="class" />
          <h1 className="text-4xl font-bold sm:text-5xl">Who shares a misunderstanding?</h1>
          <p className="max-w-2xl pt-4 text-lg">Five students answer the same question. Find the ones with the same wrong idea, then help them all at once.</p>
          {aiEnabled() && <WriteClass groups={groups} isGuest={teacher.isGuest} />}
          <ul className="grid gap-4 pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ course, total, done, next }) => (
              <li key={course.id}>
                <Link href={`/class/${next.id}`} className="flex h-full flex-col justify-between gap-5 rounded-2xl border-2 border-ink lift p-5" style={{ background: CATEGORY_COLOR[course.category] }}>
                  <span>
                    <span className="flex items-start justify-between gap-3 text-base"><span>{course.name}</span><b className="shrink-0 rounded-full bg-white px-3">{done ? `${done} of ${total} done` : `${total} ${total === 1 ? "class" : "classes"}`}</b></span>
                    <b className="block pt-2 text-xl leading-snug">{next.prompt}</b>
                  </span>
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex -space-x-2" aria-hidden>{next.names.map((n) => <span key={n} className="rounded-full border-2 border-white"><Avatar name={n} size={36} /></span>)}</span>
                    {next.best !== undefined && <b className="text-base">Do it again. Best: {next.best}</b>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
