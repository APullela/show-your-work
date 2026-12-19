import type { Metadata } from "next";
import { CoursePicker } from "@/components/course-picker";
import { Nav } from "@/components/nav";
import { requireTeacher } from "@/lib/auth";
import { courses } from "@/lib/courses";

export const metadata: Metadata = { title: "Choose a course" };

export default async function Setup() {
  const teacher = await requireTeacher();
  const list = courses
    .map(({ id, name, category, unitLabel, units }) => ({
      id, name, category, unitLabel,
      units: units.map(({ number, title, summary }) => ({ number, title, summary })),
    }))
    .sort((a, b) => a.category.localeCompare(b.category));
  return (
    <>
      <Nav teacher={teacher} />
      <main className="dots grow bg-mark"><div className="wrap py-10 sm:py-14"><CoursePicker courses={list} /></div></main>
    </>
  );
}
