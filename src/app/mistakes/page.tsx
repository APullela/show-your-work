import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { MistakeFinder } from "@/components/mistake-finder";
import { getTeacher } from "@/lib/auth";
import { courses, getCourse, getMisconceptions, unitName } from "@/lib/courses";
import { getResults } from "@/lib/practice";

export const metadata: Metadata = { title: "Mistakes to expect", description: "What students often get wrong in every unit of 48 courses, from grade 3 to AP." };

/** A look-up page for planning a lesson. It works without an account, and shows a teacher's own record if there is one. */
export default async function Mistakes({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const teacher = await getTeacher();
  const results = teacher ? await getResults(teacher.id) : [];
  const record: Record<string, { met: number; caught: number }> = {};
  for (const { attempt, question: q } of results) {
    if (!q.misconception) continue;
    const r = (record[`${q.courseId} ${q.misconception}`] ??= { met: 0, caught: 0 });
    r.met++;
    if (attempt.misconceptionCorrect) r.caught++;
  }
  const asked = getCourse((await searchParams).course ?? "")?.id;
  return (
    <main className="under-nav dots grow bg-[#8ec5ff] print:bg-white print:bg-none"><Paper scene="math" />
      <div className="wrap py-10 sm:py-14 print:p-0">
        <MistakeFinder
          first={asked ?? results.at(-1)?.question.courseId ?? "ap-biology"}
          record={record}
          signedIn={Boolean(teacher)}
          courses={courses.map((c) => ({
            id: c.id, name: c.name, category: c.category,
            units: c.units.map((u) => ({ number: u.number, title: unitName(c, u.number), summary: u.summary, mistakes: getMisconceptions(c.id, u.number) ?? [] })),
          }))}
        />
      </div>
    </main>
  );
}
