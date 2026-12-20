import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { ExampleNote } from "@/components/example-note";
import { WorksheetMaker } from "@/components/worksheet-maker";
import { getTeacher } from "@/lib/auth";
import { getCourse } from "@/lib/courses";
import { getResults } from "@/lib/practice";
import type { Result } from "@/lib/practice";
import seeds from "../../../data/seed-questions.json";

export const metadata: Metadata = { title: "Class worksheet" };

type Asked = Pick<Result["question"], "id" | "courseId" | "studentName" | "prompt" | "lines" | "wrongLine" | "misconception" | "correction" | "explanation">;

const toStudent = (q: Asked) => ({
  id: q.id, course: getCourse(q.courseId)!.name, name: q.studentName, prompt: q.prompt, lines: q.lines, wrongLine: q.wrongLine,
  misconception: q.misconception, correction: q.correction, explanation: q.explanation, isCode: q.courseId.includes("computer-science"),
});

const EXAMPLES = seeds.filter((q) => q.courseId === "algebra-1" && q.wrongLine !== null).slice(0, 3).map(toStudent);

/** Only students this teacher has already helped, so making a worksheet never spoils one. Until then, and for guests, three examples. */
export default async function Worksheet() {
  const teacher = await getTeacher();
  const results = !teacher || teacher.isGuest ? [] : await getResults(teacher.id);
  const helped = [...new Map(results.map(({ question: q }) => [q.id, toStudent(q)])).values()].reverse();
  const isExample = !helped.length;
  const students = isExample ? EXAMPLES : helped;
  return (
    <main className="under-nav dots grow bg-[#ffab73] print:bg-white print:bg-none"><Paper scene="english" />
      <div className="wrap py-10 sm:py-14 print:p-0">
        <div className="no-print">
          <h1 className="text-4xl font-bold sm:text-5xl">Make a worksheet</h1>
          <p className="max-w-2xl pt-4 text-lg">Print work from students you&apos;ve helped and let your real class find the mistakes. The answer key prints on its own page.</p>
        </div>
        {isExample && <div className="pt-7"><ExampleNote title="These three are examples." isGuest={!teacher || teacher.isGuest} toUse="to use the students you help." toFill="and they'll be here to use next time." /></div>}
        <WorksheetMaker students={students} />
      </div>
    </main>
  );
}
