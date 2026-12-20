import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountNeeded } from "@/components/account-needed";
import { WorksheetMaker } from "@/components/worksheet-maker";
import { requireTeacher } from "@/lib/auth";
import { getCourse } from "@/lib/courses";
import { getResults } from "@/lib/practice";

export const metadata: Metadata = { title: "Class worksheet" };

/** Only students this teacher has already helped, so making a worksheet never spoils one. */
export default async function Worksheet() {
  const teacher = await requireTeacher();
  if (teacher.isGuest) return <AccountNeeded />;
  const met = new Map((await getResults(teacher.id)).map(({ question: q }) => [q.id, {
    id: q.id, course: getCourse(q.courseId)!.name, name: q.studentName, prompt: q.prompt, lines: q.lines, wrongLine: q.wrongLine,
    misconception: q.misconception, correction: q.correction, explanation: q.explanation, isCode: q.courseId.includes("computer-science"),
  }]));
  const students = [...met.values()].reverse();
  return (
    <main className="under-nav dots grow bg-[#ffab73] print:bg-white print:bg-none"><Paper />
      <div className="wrap py-10 sm:py-14 print:p-0">
        <div className="no-print">
          <h1 className="text-4xl font-bold sm:text-5xl">Make a worksheet</h1>
          <p className="max-w-2xl pt-4 text-lg">Print work from students you&apos;ve helped and let your real class find the mistakes. The answer key prints on its own page.</p>
        </div>
        {students.length ? <WorksheetMaker students={students} /> : <div className="pop-card mt-8 max-w-xl bg-white"><h2 className="text-2xl font-bold">No students yet</h2><p className="pt-2 pb-5">Help a student first, and they&apos;ll show up here.</p><Link href="/setup" className="btn">Start practicing</Link></div>}
      </div>
    </main>
  );
}
