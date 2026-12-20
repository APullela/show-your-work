import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassRoom } from "@/components/class-room";
import { requireTeacher } from "@/lib/auth";
import { getClass } from "@/lib/classroom";
import { getCourse } from "@/lib/courses";
import { CATEGORY_COLOR, sceneFor } from "@/lib/looks";

export const metadata: Metadata = { title: "Whole class" };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireTeacher(`/class/${id}`);
  const question = await getClass(teacher.id, id);
  if (!question) notFound();
  return (
    <>
      <main className="under-nav dots grow" style={{ backgroundColor: CATEGORY_COLOR[getCourse(question.courseId)!.category] }}><Paper scene={sceneFor(getCourse(question.courseId)!.category)} />
        <div className="wrap py-8 sm:py-10"><ClassRoom key={question.id} question={question} isGuest={teacher.isGuest} /></div>
      </main>
    </>
  );
}
