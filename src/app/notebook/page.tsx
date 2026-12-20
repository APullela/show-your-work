import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { ExampleNote } from "@/components/example-note";
import { FlipBook } from "@/components/flip-book";
import { PrintButton } from "@/components/print-button";
import { getTeacher } from "@/lib/auth";
import { getClassResults } from "@/lib/classroom";
import { sampleNotebook } from "@/lib/sample-notebook";
import { getCourse, unitName } from "@/lib/courses";
import { listNames } from "@/lib/names";
import { notebook } from "@/lib/notebook";
import { getResults } from "@/lib/practice";

export const metadata: Metadata = { title: "My notebook" };

export default async function Notebook() {
  const teacher = await getTeacher();
  const pages = !teacher || teacher.isGuest ? [] : notebook(...(await Promise.all([getResults(teacher.id), getClassResults(teacher.id)]))).map((e) => {
    const course = getCourse(e.courseId)!;
    return { ...e, course: course.name, context: `${course.name} · ${unitName(course, e.unitNumber)}`, isCode: e.courseId.includes("computer-science") };
  });
  return (
    <main className="under-nav dots grow bg-[#8ec5ff] print:bg-white print:bg-none"><Paper scene="math" />
      <div className="wrap py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pb-8">
          <div>
            <h1 className="text-4xl font-bold sm:text-5xl">My notebook</h1>
            <p className="max-w-2xl pt-4 text-lg">{pages.length ? "Every misconception you've met, with what's right and what you said. Print it and keep it for your real class." : "Every misconception you meet gets a page in here."}</p>
          </div>
          {pages.length > 0 && <div className="no-print flex flex-wrap items-center gap-3"><Link href="/worksheet" className="btn btn-quiet">Make a class worksheet</Link><PrintButton /></div>}
        </div>
        {!pages.length && <ExampleNote title="These pages are examples." isGuest={!teacher || teacher.isGuest} toUse="to start your own notebook." toFill="to fill your first page." />}
        <FlipBook pages={pages.length ? pages : sampleNotebook} />
        <ol className="hidden space-y-5 print:block">
          {pages.map((p) => (
            <li key={p.id} className="border-b border-ink pb-4">
              <b className="text-lg">{p.misconception}</b>
              <p className="text-base text-soft">{p.context}</p>
              <p><b>{listNames(p.students)} wrote:</b> {p.line}</p>
              {p.correction && <p><b>What&apos;s right:</b> {p.correction}</p>}
              <p>{p.explanation}</p>
              {p.feedback && <p><b>You wrote back:</b> {p.feedback}</p>}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
