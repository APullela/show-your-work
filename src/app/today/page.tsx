import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CrowdChart } from "@/components/crowd-chart";
import { TodayCard } from "@/components/today-card";
import { getTeacher } from "@/lib/auth";
import { crowdFor, getToday, getWeek } from "@/lib/practice";

export const metadata: Metadata = { title: "Today's student", description: "One new student every day, the same for every teacher. Can you find the mistake?" };

/** The page a copied result links to. It works without an account. */
/** How far each day's card tips on the line, so they don't hang in a perfectly straight row. */
const TILT = [-2.4, 1.6, -1.1, 2.1, -1.7, 1.2, -2];

export default async function Today() {
  const teacher = await getTeacher();
  const today = await getToday(teacher?.id);
  const crowd = teacher && today.attemptId ? await crowdFor(teacher.id, today.attemptId) : null;
  const week = await getWeek(teacher?.id);
  return (
    <main className="under-nav dots grow bg-mark"><Paper scene="school" />
      <div className="wrap max-w-4xl py-10 sm:py-14">
        <h1 className="text-4xl font-bold sm:text-5xl">One student a day</h1>
        <p className="max-w-2xl pt-4 pb-8 text-lg">Every teacher gets the same student today. Help them, then see what everyone else picked.</p>
        <TodayCard today={today} signedIn={Boolean(teacher)} here />
        {crowd && <div className="panel mb-12"><CrowdChart crowd={crowd} /></div>}
        <h2 className="text-2xl font-bold">This week</h2>
        {/* The week hangs on a classroom clothesline, each day pinned up with a clothespin */}
        <ol className="grid grid-cols-4 gap-x-3 gap-y-5 pt-4 sm:grid-cols-7">
          {week.map((d, i) => (
            <li key={d.day} className="hang">
              <svg className="hang-rope" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden><path d="M0 2Q50 14 100 2" /></svg>
              <div className={`hang-card rounded-2xl px-2 py-3 shadow-md text-center ${d.met ? "bg-[#7fdfae]" : "bg-white"}`} style={{ "--r": `${TILT[i % TILT.length]}deg` } as React.CSSProperties}>
                <span className="clothespin" aria-hidden />
                <span className="block text-base">{d.day}</span>
                <span className="flex justify-center py-1.5" aria-hidden><Avatar name={d.name} size={48} mood={d.met ? "happy" : "neutral"} /></span>
                <b className="block text-base">{d.name}</b>
                <span className="block text-base">{d.met ? "Met" : d.isToday ? "Waiting" : "Not met"}</span>
              </div>
            </li>
          ))}
        </ol>
        {!teacher && <p className="pt-8">Already have an account? <Link href="/login?mode=login" className="link">Log in</Link> first to keep your score.</p>}
      </div>
    </main>
  );
}
