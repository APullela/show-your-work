import type { Metadata } from "next";
import Link from "next/link";
import { AccountNeeded } from "@/components/account-needed";
import { AgainButton } from "@/components/again-button";
import { Attendance } from "@/components/attendance";
import { Badges } from "@/components/badges";
import { EmailReport } from "@/components/email-report";
import { PrintButton } from "@/components/print-button";
import { Bars, Missed, Stat } from "@/components/report-bits";
import { ThenAndNow } from "@/components/then-and-now";
import { TrendChart } from "@/components/trend-chart";
import { requireTeacher } from "@/lib/auth";
import { classResults } from "@/lib/classroom";
import { emailEnabled } from "@/lib/email";
import { getMistakes, getResults } from "@/lib/practice";
import { badges, byUnit, feedbackHabits, growth, minutesOf, missedMisconceptions, streak, summary, timeText, trend, workOn } from "@/lib/report";
import { classScoreOf } from "@/lib/score";

export const metadata: Metadata = { title: "Score report" };

export default async function Dashboard() {
  const teacher = await requireTeacher();
  if (teacher.isGuest) return <AccountNeeded />;
  const [results, classes, missed] = await Promise.all([getResults(teacher.id), classResults(teacher.id), getMistakes(teacher.id)]);

  if (!results.length) {
    return (
      <>
        <main className="under-nav wrap max-w-xl grow py-24 text-center">
          <h1 className="text-4xl font-bold">Your score report will show up here</h1>
          <p className="py-5 text-lg text-soft">Answer a few questions and you&apos;ll see your strongest units and what to work on next.</p>
          <Link href="/setup" className="btn">Start practicing</Link>
          <p className="pt-5"><Link href="/dashboard/grand" className="link">Grand score report</Link></p>
          {classes.length > 0 && <div className="pt-14 text-left"><Classes rows={classes} /></div>}
        </main>
      </>
    );
  }

  const total = summary(results);
  const units = byUnit(results);
  const sessions = trend(results);
  const change = growth(results);
  const days = streak(results.map((r) => r.attempt.submittedAt!));
  const habits = feedbackHabits(results);
  const { split, first, strong } = workOn(units);
  const weakest = results.find((r) => `${r.question.courseId}/${r.question.unitNumber}` === units[0].key)!.question;
  const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

  return (
    <>
      <main>
        <div className="under-nav dots bg-desk">
          <div className="wrap flex flex-wrap items-end justify-between gap-x-14 gap-y-8 py-10 sm:py-14">
            <div>
              <h1 className="text-4xl font-bold">{teacher.name.split(" ")[0]}&apos;s score report</h1>
              <p className="hidden pt-2 text-lg print:block">{teacher.name} · {new Date().toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/New_York" })}</p>
              <dl className="tiles">
                <Stat label="Average score" value={String(total.score)} />
                <Stat label="Students helped" value={String(results.length)} />
                <Stat label="Time practiced" value={timeText(minutesOf(results))} />
                <Stat label="Streak" value={`${days} ${days === 1 ? "day" : "days"}`} />
              </dl>
            </div>
            <div className="no-print flex flex-wrap items-center gap-3">
              {units[0].value < 80 ? (
                <AgainButton courseId={weakest.courseId} unitNumber={weakest.unitNumber}>Practice my weakest unit</AgainButton>
              ) : (
                <Link href="/setup" className="btn">Practice now</Link>
              )}
              <Link href="/dashboard/grand" className="btn btn-quiet">Grand score report</Link>
              {emailEnabled() && <EmailReport confirmed={teacher.confirmed} />}
            </div>
          </div>
        </div>
        <div className="wrap grid gap-x-14 gap-y-14 py-12 md:grid-cols-2">
          {change && <ThenAndNow growth={change} />}
          <section><h2 className="pb-5 text-2xl font-bold">{split ? "Work on these" : "Score by unit"}</h2><Bars rows={first} showCourse /></section>
          <section><h2 className="pb-5 text-2xl font-bold">Misconceptions to review</h2><Missed rows={missedMisconceptions(results)} /><p className="no-print flex flex-wrap gap-2.5 pt-4"><Link href="/weak-spots" className="link">Fix my mistakes</Link><Link href="/notebook" className="link">Open my notebook</Link><Link href="/worksheet" className="link">Make a worksheet</Link></p></section>
          {strong.length > 0 && <section><h2 className="pb-5 text-2xl font-bold">Strongest</h2><Bars rows={strong} showCourse /></section>}
          {sessions.length > 1 && (
            <section className="min-w-0 print:col-span-2"><h2 className="pb-3 text-2xl font-bold">Score per session</h2><TrendChart points={sessions.slice(-20).map((s) => ({ ...s, label: day(s.date) }))} /></section>
          )}
          <section className="min-w-0 print:col-span-2">
            <h2 className="pb-4 text-2xl font-bold">Attendance</h2>
            <Attendance dates={[...results.map((r) => r.attempt.submittedAt!), ...classes.map((c) => c.createdAt)]} />
          </section>
          {habits && (
            <section>
              <h2 className="text-2xl font-bold">How you give feedback</h2>
              <ul className="space-y-4 pt-4">
                {habits.rows.map((g) => (
                  <li key={g.key}>
                    <span className="flex items-baseline justify-between gap-4"><span>{g.label}</span><b>{g.value}%</b></span>
                    <div className="mt-1.5 h-3 rounded-r bg-[#e4e9fb]"><div className="h-full rounded-r bg-[#3346d3]" style={{ width: `${Math.max(g.value, 1)}%` }} /></div>
                  </li>
                ))}
              </ul>
              {habits.tip && <p className="mt-5 rounded-xl bg-mark px-4 py-3"><b>Try this next:</b> {habits.tip}</p>}
            </section>
          )}
          <section className="no-print md:col-span-2">
            <h2 className="pb-4 text-2xl font-bold">Badges</h2>
            <Badges list={badges(results, days, classes, missed.filter((m) => m.fixed).length)} />
          </section>
          {classes.length > 0 && <section className="md:col-span-2"><Classes rows={classes} /></section>}
          <section className="md:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-3 pb-4">
              <div><h2 className="text-2xl font-bold">Practice log</h2><p className="pt-1 text-soft">Each student counts for up to 10 minutes.</p></div>
              <span className="no-print"><PrintButton className="btn btn-quiet" /></span>
            </div>
            <ul>
              {[...sessions].reverse().map((s, i) => (
                <li key={s.id} className={`pb-3 ${i >= 10 ? "hidden print:block" : ""}`}>
                  <Link href={`/report/${s.id}`} className="flex min-h-14 items-center justify-between gap-4 rounded-xl border-2 border-ink px-4 py-2 hover:bg-mark">
                    <span><b>{s.course}</b><span className="block text-base text-soft">{day(s.date)} · {s.count} {s.count === 1 ? "student" : "students"} · {timeText(s.minutes)}</span></span><b>{s.score}</b>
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

function Classes({ rows }: { rows: Awaited<ReturnType<typeof classResults>> }) {
  return (
    <>
      <h2 className="pb-3 text-2xl font-bold">Whole classes</h2>
      <ul>
        {rows.slice(0, 6).map((r) => (
          <li key={r.id} className="flex min-h-14 items-center justify-between gap-4 border-b-2 border-line py-3">
            <span><b>{r.prompt}</b><span className="block text-base text-soft">{r.context} · {r.sorted} of 5 students sorted</span></span>
            <b>{classScoreOf(r)}</b>
          </li>
        ))}
      </ul>
    </>
  );
}
