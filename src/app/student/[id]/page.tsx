import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { MeetStudent } from "@/components/meet-student";
import { getTeacher } from "@/lib/auth";
import { getCourse, unitName } from "@/lib/courses";
import { CATEGORY_COLOR, sceneFor } from "@/lib/looks";
import { getSent } from "@/lib/practice";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = getSent((await params).id);
  return q ? { title: `Can you help ${q.studentName}?`, description: `${q.studentName} answered this: ${q.prompt} Find out what went wrong, if anything, and write back.` } : {};
}

/** Where a colleague's link leads. It works without an account. */
export default async function SentStudent({ params }: Props) {
  const q = getSent((await params).id);
  if (!q) notFound();
  const teacher = await getTeacher();
  const course = getCourse(q.courseId)!;
  return (
    <main className="under-nav dots grow" style={{ backgroundColor: CATEGORY_COLOR[course.category] }}><Paper scene={sceneFor(course.category)} />
      <div className="wrap max-w-3xl py-8 sm:py-10">
        <div className="pop-card bg-white text-center sm:px-10 sm:py-7">
          <p className="text-lg">A colleague sent you a student</p>
          <span className="mx-auto mt-3 block w-fit rounded-full border-4 border-ink"><Avatar name={q.studentName} size={92} /></span>
          <h1 className="pt-4 text-4xl font-bold sm:text-5xl">Can you help {q.studentName}?</h1>
          <p className="pt-3 text-soft">{course.name} · {unitName(course, q.unitNumber)}</p>
          <p className="mx-auto mt-4 max-w-xl rounded-2xl bg-mark px-5 py-4 text-xl font-bold whitespace-pre-line">{q.prompt}</p>
          <p className="mx-auto max-w-lg pt-4">Read {q.studentName}&apos;s work, find where it goes wrong (if it does), then write back and see what they say.</p>
          <MeetStudent id={q.id} name={q.studentName} signedIn={Boolean(teacher)} />
        </div>
        {!teacher && <p className="pt-6 text-center">Already have an account? <Link href="/login?mode=login" className="link">Log in</Link> first to keep your score.</p>}
      </div>
    </main>
  );
}
