import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Nav } from "@/components/nav";
import { PracticeRoom } from "@/components/practice-room";
import { aiEnabled } from "@/lib/ai/client";
import { requireTeacher } from "@/lib/auth";
import { getPractice } from "@/lib/practice";

export const metadata: Metadata = { title: "Practice" };

export default async function Practice({ params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  const { id } = await params;
  const run = await getPractice(teacher.id, id);
  if (!run) notFound();
  if (run.finishedAt) redirect(`/report/${id}`);
  return (
    <>
      <Nav teacher={teacher} />
      <main className="wrap grow py-8 sm:py-10"><PracticeRoom practiceId={id} aiEnabled={aiEnabled()} /></main>
    </>
  );
}
