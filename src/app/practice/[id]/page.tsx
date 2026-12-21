import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PracticeRoom } from "@/components/practice-room";
import { aiEnabled } from "@/lib/ai/client";
import { requireTeacher } from "@/lib/auth";
import { getCourse } from "@/lib/courses";
import { CATEGORY_COLOR, sceneFor } from "@/lib/looks";
import { getPractice } from "@/lib/practice";

export const metadata: Metadata = { title: "Practice" };

/** "Sam Rivera" signs as "S.R.", and a one-word name is written out in full. */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return words[0] ?? "";
  return `${words[0][0]}.${words.at(-1)![0]}.`.toUpperCase();
}

export default async function Practice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireTeacher(`/practice/${id}`);
  const run = await getPractice(teacher.id, id);
  if (!run) notFound();
  if (run.finishedAt) redirect(`/report/${id}`);
  return (
    <>
      <main className="under-nav dots grow" style={{ backgroundColor: CATEGORY_COLOR[getCourse(run.courseId)!.category] }}><Paper scene={sceneFor(getCourse(run.courseId)!.category)} />
        <div className="wrap py-8 sm:py-10"><PracticeRoom practiceId={id} aiEnabled={aiEnabled()} isGuest={teacher.isGuest} signature={teacher.isGuest ? "" : initials(teacher.name)} /></div>
      </main>
    </>
  );
}
