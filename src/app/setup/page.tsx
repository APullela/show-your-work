import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AccountPrompt } from "@/components/account-prompt";
import { CoursePicker } from "@/components/course-picker";
import { TodayCard } from "@/components/today-card";
import { getToday } from "@/lib/practice";
import { getTeacher } from "@/lib/auth";
import { courses } from "@/lib/courses";

export const metadata: Metadata = { title: "Choose a course" };

export default async function Setup() {
  const teacher = await getTeacher();
  const list = courses
    .map(({ id, name, category, unitLabel, units }) => ({
      id, name, category, unitLabel,
      units: units.map(({ number, title, summary, examWeight }) => ({ number, title, summary, examWeight })),
    }));
  return (
    <>
      {(!teacher || teacher.isGuest) && <AccountPrompt isGuest={Boolean(teacher)} known={(await cookies()).has("has_account")} />}
      <main className="under-nav dots grow bg-mark"><Paper scene="school" /><div className="wrap py-10 sm:py-14"><CoursePicker courses={list} signedIn={Boolean(teacher)} today={<TodayCard today={await getToday(teacher?.id)} signedIn={Boolean(teacher)} />} /></div></main>
    </>
  );
}
