import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/nav";
import { Bars, Missed, Stat } from "@/components/report-bits";
import { TrendChart } from "@/components/trend-chart";
import { requireTeacher } from "@/lib/auth";
import { getResults } from "@/lib/practice";
import { byUnit, missedMisconceptions, streak, summary, trend } from "@/lib/report";

export const metadata: Metadata = { title: "Progress" };

export default async function Dashboard() {
  const teacher = await requireTeacher();
  const results = await getResults(teacher.id);

  if (!results.length) {
    return (
      <>
        <Nav teacher={teacher} />
        <main className="wrap max-w-xl grow py-24 text-center">
          <h1 className="text-4xl font-bold">Your progress will show up here</h1>
          <p className="py-5 text-lg text-soft">Answer a few questions and you&apos;ll see your strongest units, your weak spots and what to work on next.</p>
          <Link href="/setup" className="btn">Start practicing</Link>
        </main>
      </>
    );
  }

  const total = summary(results);
  const units = byUnit(results);
  const sessions = trend(results);
  const days = streak(results.map((r) => r.attempt.submittedAt!));
  const weak = units.slice(0, 4);
  const strong = units.slice(4).reverse().slice(0, 4);
  const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <>
      <Nav teacher={teacher} />
      <main>
        <div className="bg-desk">
          <div className="wrap flex flex-wrap items-end justify-between gap-x-14 gap-y-8 py-10 sm:py-14">
            <div>
              <h1 className="text-4xl font-bold">{teacher.isGuest ? "Your progress" : `${teacher.name.split(" ")[0]}'s progress`}</h1>
              <dl className="flex flex-wrap gap-x-12 gap-y-5 pt-6 [&_dt]:text-ink">
                <Stat label="Average score" value={String(total.score)} />
                <Stat label="Students helped" value={String(results.length)} />
                <Stat label="Streak" value={`${days} ${days === 1 ? "day" : "days"}`} />
              </dl>
            </div>
            <Link href="/setup" className="btn">Practice now</Link>
          </div>
        </div>
        {teacher.isGuest && (
          <p className="wrap pt-6"><Link href="/login?save=1" className="link">Create an account</Link> to keep this progress when you leave.</p>
        )}
        <div className="wrap grid gap-x-14 gap-y-14 py-12 md:grid-cols-2">
          <section><h2 className="pb-5 text-2xl font-bold">{strong.length ? "Work on these" : "Score by unit"}</h2><Bars rows={weak} showCourse /></section>
          <section><h2 className="pb-5 text-2xl font-bold">Misconceptions you miss most</h2><Missed rows={missedMisconceptions(results)} /></section>
          {strong.length > 0 && <section><h2 className="pb-5 text-2xl font-bold">Strongest</h2><Bars rows={strong} showCourse /></section>}
          {sessions.length > 1 && (
            <section><h2 className="pb-3 text-2xl font-bold">Score per session</h2><TrendChart points={sessions.slice(-20).map((s) => ({ ...s, label: day(s.date) }))} /></section>
          )}
          <section className="md:col-span-2">
            <h2 className="pb-3 text-2xl font-bold">Past sessions</h2>
            <ul>
              {[...sessions].reverse().slice(0, 10).map((s) => (
                <li key={s.id} className="border-b-2 border-line">
                  <Link href={`/report/${s.id}`} className="flex min-h-14 items-center justify-between gap-4 rounded-lg px-2 py-2 hover:bg-mark">
                    <span><b>{s.course}</b><span className="block text-base text-soft">{day(s.date)} · {s.count} {s.count === 1 ? "question" : "questions"}</span></span><b>{s.score}</b>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}
