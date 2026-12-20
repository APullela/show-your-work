import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AccountPrompt } from "@/components/account-prompt";
import { CoursePicker } from "@/components/course-picker";
import { TodayCard } from "@/components/today-card";
import { getToday } from "@/lib/practice";
import { requireTeacher } from "@/lib/auth";
import { courses } from "@/lib/courses";

export const metadata: Metadata = { title: "Choose a course" };

export default async function Setup() {
  const teacher = await requireTeacher();
  const list = courses
    .map(({ id, name, category, unitLabel, units }) => ({
      id, name, category, unitLabel,
      units: units.map(({ number, title, summary }) => ({ number, title, summary })),
    }));
  return (
    <>
      {teacher.isGuest && <AccountPrompt isGuest known={(await cookies()).has("has_account")} />}
      <main className="under-nav dots grow bg-mark"><Paper /><div className="wrap py-10 sm:py-14"><CoursePicker courses={list} today={<TodayCard today={await getToday(teacher.id)} />} /></div></main>
    </>
  );
}
