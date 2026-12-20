import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { LessonForm, LessonNeedsAccount } from "@/components/lesson-form";
import { ModeSwitch } from "@/components/mode-switch";
import { aiEnabled } from "@/lib/ai/client";
import { getTeacher } from "@/lib/auth";
import { courses, getCourse, unitName } from "@/lib/courses";
import { getLessons, getResults } from "@/lib/practice";

export const metadata: Metadata = { title: "My lesson" };

export default async function MyLesson() {
  const teacher = await getTeacher();
  const [written, results] = teacher ? await Promise.all([getLessons(teacher.id), getResults(teacher.id)]) : [[], []];
  const lessons = [...Map.groupBy(written, (q) => q.prompt)].map(([question, all]) => ({
    question, courseId: all[0].courseId, unitNumber: all[0].unitNumber, students: all.map((q) => q.studentName),
    context: `${getCourse(all[0].courseId)!.name} · ${unitName(getCourse(all[0].courseId)!, all[0].unitNumber)}`,
  }));
  const list = courses.map(({ id, name, category, units }) => ({ id, name, category, units: units.map(({ number, title }) => ({ number, title })) }));
  return (
    <main className="under-nav dots grow bg-mark"><Paper scene="school" />
      <div className="wrap py-10 sm:py-14">
        <ModeSwitch mode="mine" />
        <h1 className="text-4xl font-bold sm:text-5xl">How could your students get it wrong?</h1>
        <p className="max-w-2xl pt-4 text-lg">Bring a question you&apos;re about to teach. A made-up student answers it with one real misunderstanding, so you meet it before your class does.</p>
        {!teacher || teacher.isGuest ? <LessonNeedsAccount /> : aiEnabled() ? <LessonForm courses={list} lessons={lessons} recent={(written[0] ?? results.at(-1)?.question)?.courseId} /> : <p className="pt-8 text-lg font-bold">This needs AI, which isn&apos;t set up here yet.</p>}
      </div>
    </main>
  );
}
