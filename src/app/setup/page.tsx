import type { Metadata } from "next";
import { CoursePicker } from "@/components/course-picker";
import { Nav } from "@/components/nav";
import { aiEnabled } from "@/lib/ai/client";
import { requireTeacher } from "@/lib/auth";
import { courses, isReady } from "@/lib/courses";

export const metadata: Metadata = { title: "Choose a course" };

export default async function Setup() {
  const teacher = await requireTeacher();
  const list = courses
    .map(({ id, name, category, unitLabel, units }) => ({
      id, name, category, unitLabel, ready: isReady(id),
      units: units.map(({ number, title, summary }) => ({ number, title, summary })),
    }))
    .sort((a, b) => Number(b.ready) - Number(a.ready));
  return (
    <>
      <Nav teacher={teacher} />
      <main className="wrap max-w-3xl py-10 sm:py-14"><CoursePicker courses={list} aiEnabled={aiEnabled()} /></main>
    </>
  );
}
