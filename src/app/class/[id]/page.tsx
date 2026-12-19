import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassRoom } from "@/components/class-room";
import { Nav } from "@/components/nav";
import { requireTeacher } from "@/lib/auth";
import { courseOfClass, getClass } from "@/lib/classroom";
import { CATEGORY_COLOR } from "@/lib/looks";

export const metadata: Metadata = { title: "Whole class" };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  const question = getClass((await params).id);
  if (!question) notFound();
  return (
    <>
      <Nav teacher={teacher} />
      <main className="dots grow" style={{ backgroundColor: CATEGORY_COLOR[courseOfClass(question.id)!.category] }}>
        <div className="wrap py-8 sm:py-10"><ClassRoom question={question} isGuest={teacher.isGuest} /></div>
      </main>
    </>
  );
}
