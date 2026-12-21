import { Paper } from "./paper";
import Link from "next/link";
import { FeatureIcon } from "./feature-icon";
import type { classResults } from "@/lib/classroom";
import type { Result } from "@/lib/practice";
import { badges, byUnit, feedbackHabits, growth, minutesOf, missedMisconceptions, streak, summary, timeText, trend, workOn } from "@/lib/report";
import { classScoreOf } from "@/lib/score";
import { AgainButton } from "./again-button";
import { Attendance } from "./attendance";
import { ScoreDial } from "./score-dial";
import { Badges, BoardTitle } from "./badges";
import { EmailReport } from "./email-report";
import { PrintButton } from "./print-button";
import { Bars, Missed, Stat } from "./report-bits";
import { ThenAndNow } from "./then-and-now";
import { TrendChart } from "./trend-chart";

type ClassRows = Awaited<ReturnType<typeof classResults>>;
type Props = {
  name: string;
  results: Result[];
  classes?: ClassRows;
  /** Mistakes the teacher has fixed since */
  fixed?: number;
  /** Misconceptions still waiting on the weak spots page */
  toFix?: number;
  /** Set when the site can send email */
  email?: { confirmed: boolean };
  /** For the made-up report anyone can open: where its one button goes */
  sample?: string;
};

const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });

/** Everything about one teacher's practice so far. */
export function ScoreReport({ name, results, classes = [], fixed = 0, toFix = 0, email, sample }: Props) {
  const total = summary(results);
  const units = byUnit(results);
  const sessions = trend(results);
  const change = growth(results);
  const days = streak(results.map((r) => r.attempt.submittedAt!));
  const habits = feedbackHabits(results);
  const missed = missedMisconceptions(results);
  const { split, first, strong } = workOn(units);
  const weakest = results.find((r) => `${r.question.courseId}/${r.question.unitNumber}` === units[0].key)!.question;

  return (
    <>
      <main>
        <div className="under-nav dots bg-desk print:bg-white print:bg-none"><Paper />
          <div className="wrap flex flex-wrap items-end justify-between gap-x-14 gap-y-8 py-10 sm:py-14">
            <div>
              <h1 className="text-4xl font-bold">{name.split(" ")[0]}&apos;s score report</h1>
              {sample && <p className="max-w-lg pt-3 text-lg">This is a sample. {name.split(" ")[0]} is made up, but your report works the same way.</p>}
              <p className="hidden pt-2 text-lg print:block">{name} · {new Date().toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/New_York" })}</p>
              <dl className="tiles">
                <Stat label="Average score" value={String(total.score)} />
                <Stat label="Students helped" value={String(results.length)} />
                <Stat label="Time practiced" value={timeText(minutesOf(results))} />
                <Stat label="Streak" value={`${days} ${days === 1 ? "day" : "days"}`} />
              </dl>
            </div>
            <ScoreDial score={total.score} />
            <div className="no-print flex basis-full flex-wrap items-center gap-3">
              {sample ? <Link href={sample} className="btn text-lg">{sample === "/setup" ? "Practice now" : "Make your own"}</Link> : (
                <>
                  {units[0].value < 80 ? (
                    <AgainButton courseId={weakest.courseId} unitNumber={weakest.unitNumber}>Practice my weakest unit</AgainButton>
                  ) : (
                    <Link href="/setup" className="btn">Practice now</Link>
                  )}
                  <Link href="/dashboard/grand" className="btn btn-quiet">Grand score report</Link>
                  {email && <EmailReport confirmed={email.confirmed} />}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="dots bg-mark print:bg-white print:bg-none"><Paper scene="school" />
        {!sample && (
          <nav aria-label="Use your results" className="wrap no-print pt-10">
            <ul className="grid gap-4 md:grid-cols-3">
              {([
                ["fix", "/weak-spots", "Fix my mistakes", toFix ? `${toFix} ${toFix === 1 ? "misconception" : "misconceptions"} to try again` : "Nothing to fix right now", "#ff9fb8"],
                ["book", "/notebook", "Open my notebook", "A page for every misconception you've met", "#8ec5ff"],
                ["print", "/worksheet", "Make a worksheet", "Print your students' work for your real class", "#7fdfae"],
              ] as const).map(([icon, href, title, text, color]) => (
                <li key={href}><Link href={href} className="lift raised flex h-full items-center gap-4 rounded-2xl border-2 border-ink p-4" style={{ background: color }}>
                  <span className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-ink bg-white"><FeatureIcon name={icon} size={26} /></span>
                  <span><b className="block font-display text-xl leading-tight">{title}</b><span className="block pt-0.5 leading-snug">{text}</span></span>
                </Link></li>
              ))}
            </ul>
          </nav>
        )}
        <div className="wrap grid gap-5 py-10 md:grid-cols-2 print:gap-10 print:py-6">
          {change && <ThenAndNow growth={change} />}
          <section className="panel"><h2 className="pb-5 text-2xl font-bold">{split ? "Work on these" : "Score by unit"}</h2><Bars rows={first} showCourse /></section>
          <section className="panel"><h2 className="pb-5 text-2xl font-bold">Misconceptions to review</h2><Missed rows={missed} /></section>
          {strong.length > 0 && <section className="panel"><h2 className="pb-5 text-2xl font-bold">Strongest</h2><Bars rows={strong} showCourse /></section>}
          {sessions.length > 1 && (
            <section className="panel min-w-0"><h2 className="pb-3 text-2xl font-bold">Score per session</h2><TrendChart points={sessions.slice(-20).map((s) => ({ ...s, label: day(s.date) }))} /></section>
          )}
          <section className="panel min-w-0">
            <h2 className="pb-4 text-2xl font-bold">Attendance</h2>
            <Attendance dates={[...results.map((r) => r.attempt.submittedAt!), ...classes.map((c) => c.createdAt)]} />
          </section>
          {habits && (
            <section className="panel">
              <h2 className="text-2xl font-bold">How you give feedback</h2>
              <ul className="space-y-4 pt-4">
                {habits.rows.map((g) => (
                  <li key={g.key}>
                    <span className="flex items-baseline justify-between gap-4"><span>{g.label}</span><b>{g.value}%</b></span>
                    <div className="mt-1.5 h-3 rounded-full bg-[#e4e9fb]"><div className="grow-line h-full origin-left rounded-full bg-[#3346d3]" style={{ width: `${Math.max(g.value, 1)}%` }} /></div>
                  </li>
                ))}
              </ul>
              {habits.tip && <p className="sticky-tip mt-7"><b>Try this next:</b> {habits.tip}</p>}
            </section>
          )}
          <section className="panel bulletin no-print md:col-span-2">
            <BoardTitle text="Badges" />
            <Badges list={badges(results, days, classes, fixed)} />
          </section>
          {classes.length > 0 && <section className="panel md:col-span-2"><Classes rows={classes} /></section>}
          <section className="panel md:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-3 pb-4">
              <div><h2 className="text-2xl font-bold">Practice log</h2><p className="pt-1 text-soft">Each student counts for up to 10 minutes.</p></div>
              <span className="no-print"><PrintButton /></span>
            </div>
            {/* A page from a teacher's grade book: green rules, a red margin before the scores, and each score written in pen */}
            <div className="gradebook">
              <p className="gradebook-head" aria-hidden>
                <span>Date</span><span>Course</span><span>Students</span><span>Time</span><span>Score</span>
              </p>
              <ul>
                {[...sessions].reverse().map((s, i) => (
                  <li key={s.id} className={i >= 10 ? "hidden print:block" : ""}>
                    {sample ? <div className="gradebook-row"><Session s={s} /></div> : <Link href={`/report/${s.id}`} className="gradebook-row"><Session s={s} /></Link>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
        </div>
      </main>
    </>
  );
}

function Session({ s }: { s: ReturnType<typeof trend>[number] }) {
  const students = `${s.count} ${s.count === 1 ? "student" : "students"}`;
  // Green pen for strong scores, blue for middling ones, red for the ones to look at again
  const ink = s.score < 60 ? "var(--color-pen)" : s.score < 85 ? "var(--color-blue)" : "var(--color-good)";
  return (
    <>
      <span className="tabular-nums">{day(s.date)}</span>
      <span><b>{s.course}</b><span className="block text-sm text-soft sm:hidden">{students} · {timeText(s.minutes)}</span></span>
      <span><span className="sr-only">, </span>{s.count}<span className="sr-only"> {s.count === 1 ? "student" : "students"}</span></span>
      <span><span className="sr-only">, </span>{timeText(s.minutes)}</span>
      <span><span className="sr-only">, score </span><span className="gradebook-score hand-quick" style={{ color: ink }}>{s.score}</span></span>
    </>
  );
}

export function Classes({ rows }: { rows: ClassRows }) {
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
