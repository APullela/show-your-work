import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { ClassCards } from "@/components/class-cards";
import { ModeSwitch } from "@/components/mode-switch";
import { WriteClass } from "@/components/new-class";
import { getTeacher } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai/client";
import { listClasses } from "@/lib/classroom";
import { courses } from "@/lib/courses";

export const metadata: Metadata = { title: "Whole class" };

export default async function Classes() {
  const teacher = await getTeacher();
  const cards = await listClasses(teacher?.id);
  const groups = [...Map.groupBy(courses, (c) => c.category)].map(([category, all]): [string, { id: string; name: string }[]] => [category, all.map(({ id, name }) => ({ id, name }))]);
  return (
    <>
      <main className="under-nav dots grow bg-mark"><Paper scene="school" />
        <div className="wrap py-10 sm:py-14">
          <ModeSwitch mode="class" />
          <h1 className="text-4xl font-bold max-[350px]:text-3xl! sm:text-5xl">Who shares a misunderstanding?</h1>
          <p className="max-w-2xl pt-4 text-lg">Five students answer the same question. Find the ones with the same wrong idea, then help them all at once.</p>
          {aiEnabled() && <WriteClass groups={groups} isGuest={!teacher || teacher.isGuest} />}
          <ClassCards signedIn={Boolean(teacher)} cards={cards.map(({ course, ...rest }) => ({ id: course.id, name: course.name, category: course.category, ...rest }))} />
        </div>
      </main>
    </>
  );
}
