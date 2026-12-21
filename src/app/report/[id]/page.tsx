import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { notFound, redirect } from "next/navigation";
import { AccountNeeded } from "@/components/account-needed";
import { AgainButton } from "@/components/again-button";
import { CoachingCard, Tick } from "@/components/coaching-card";
import { ChatLog } from "@/components/chat";
import { CountUp } from "@/components/effects";
import { EmailReport } from "@/components/email-report";
import { ExitTicket } from "@/components/exit-ticket";
import { PrintButton } from "@/components/print-button";
import { Bars, Missed } from "@/components/report-bits";
import { Seal } from "@/components/seal";
import { SendStudent } from "@/components/send-student";
import { WorkSheet } from "@/components/work-sheet";
import { requireTeacher } from "@/lib/auth";
import { getCourse, unitName } from "@/lib/courses";
import { paperFor } from "@/lib/looks";
import { emailEnabled } from "@/lib/email";
import { outcomeOf, whyOf } from "@/lib/later";
import { getPractice, getResults } from "@/lib/practice";
import { byUnit, missedMisconceptions, newBadges, summary } from "@/lib/report";
import { scoreOf } from "@/lib/score";
import type { Personality } from "@/lib/types";

export const metadata: Metadata = { title: "Session report" };

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await requireTeacher(`/report/${id}`);
  const run = await getPractice(teacher.id, id);
  if (!run) notFound();
  const all = await getResults(teacher.id);
  const results = all.filter((r) => r.attempt.practiceId === id);
  if (!results.length) redirect(`/practice/${id}`);
  if (teacher.isGuest) return <AccountNeeded reportId={id} helped={results.length} />;

  const course = getCourse(run.courseId)!;
  const total = summary(results);
  const units = byUnit(results);
  const missed = missedMisconceptions(results);
  const weakest = units[0];
  const fixed = results.filter((r) => r.attempt.lineCorrect && r.attempt.misconceptionCorrect).length;
  const weeks = results.filter(({ attempt: a }) => a.later && a.coaching && a.later.outcome === outcomeOf(a.coaching, a.chat));
  const focus = weakest.value < 80 ? results.find((r) => `${r.question.courseId}/${r.question.unitNumber}` === weakest.key)!.question.unitNumber : null;

  return (
    <>
      <main>
        <div className="under-nav dots bg-desk print:bg-white print:bg-none"><Paper />
          <div className="wrap grid gap-8 py-10 sm:py-14 md:grid-cols-[auto_1fr] md:items-center md:gap-16 print:grid-cols-[1fr_auto] print:items-start print:py-0">
            <div>
              <h1 className="text-2xl font-bold">{course.name}: session report</h1>
              <p className="pt-3 font-display text-[clamp(7rem,15vw,11rem)] leading-[0.85] font-extrabold print:text-8xl"><span className="relative inline-block"><CountUp to={total.score} /><GradeCircle /></span><span className="pl-2 text-3xl font-bold"> / 100</span></p>
              <p className="pt-6 text-xl font-bold">You got {fixed} of {results.length} right</p>
              <ul className="flex flex-wrap gap-2 pt-3 pb-4" aria-hidden>
                {results.map(({ attempt: a, question: q }, i) => <li key={a.id} className="slap rounded-full border-2 border-ink" style={{ animationDelay: `${0.5 + i * 0.12}s` }}><Avatar name={q.studentName} size={54} mood={a.lineCorrect && a.misconceptionCorrect ? "happy" : "confused"} /></li>)}
              </ul>
              <div className="flex items-end gap-4 pt-2">
                <span className="slap shrink-0" style={{ animationDelay: "1.1s" }}><Seal className="size-22" /></span>
                <div className="min-w-0 pb-1">
                  <p className="signature hand-quick -rotate-2 pr-3 text-[2.1rem] leading-tight text-[#2a3cc4]">{teacher.name}</p>
                  <p className="mt-0.5 border-t-2 border-ink/35 pt-1 text-base">Teacher · {run.createdAt.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/New_York" })}</p>
                </div>
              </div>
            </div>
            <ExitTicket
              earned={newBadges(all, id)}
              rows={results.map(({ attempt: a, question: q }) => ({ name: q.studentName, score: scoreOf(a), solved: Boolean(a.lineCorrect && a.misconceptionCorrect) }))}
              stats={[["Found the line", `${total.line}%`], ["Named the misconception", `${total.misconception}%`], ...(total.feedback === null ? [] : [["Feedback quality", `${total.feedback}%`] as [string, string]]), ...(weeks.length ? [["Stuck a week later", `${weeks.filter((r) => r.attempt.later!.outcome === "stuck").length} of ${weeks.length}`] as [string, string]] : [])]}
            />
          </div>
        </div>

        <div className="dots bg-mark print:bg-white print:bg-none"><Paper scene="school" /><div className="wrap space-y-5 py-10 print:space-y-8 print:py-6">
        <section className="panel"><div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold">What to practice next</h2>
            <p className="pt-1">{run.mode === "fix" && <b className="block pb-1">You fixed {fixed} of {results.length} {results.length === 1 ? "mistake" : "mistakes"}. </b>}{focus === null ? "You did well across the board. Keep going and the mistakes will get harder to spot." : `${unitName(course, focus)} is a good place to focus next.`}</p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-3">
            <AgainButton courseId={course.id} unitNumber={focus ?? run.unitNumber}>{focus === null ? "Keep practicing" : "Practice this unit"}</AgainButton>
            {emailEnabled() && <EmailReport practiceId={id} confirmed={teacher.confirmed} />}
            <PrintButton />
          </div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2 print:gap-10">
          <div className="panel"><h2 className="pb-5 text-2xl font-bold">Score by {course.unitLabel.toLowerCase()}</h2><Bars rows={units} /></div>
          <div className="panel"><h2 className="pb-5 text-2xl font-bold">Misconceptions to review</h2><Missed rows={missed} />{missed.length > 0 && <p className="no-print flex flex-wrap gap-2.5 pt-4"><Link href="/weak-spots" className="link">Fix my mistakes</Link><Link href="/notebook" className="link">Open my notebook</Link></p>}</div>
        </section>

        <section className="panel">
          <h2 className="pb-4 text-2xl font-bold">Each student</h2>
          {results.map(({ attempt: a, question: q }) => (
            <details key={a.id} className="group pb-3 last:pb-0">
              <summary className="flex min-h-16 list-none items-center gap-3 rounded-xl border-2 border-ink px-4 py-3 print:min-h-0 print:py-1 hover:bg-mark [&::-webkit-details-marker]:hidden">
                <Tick ok={Boolean(a.lineCorrect && a.misconceptionCorrect)} label={a.lineCorrect && a.misconceptionCorrect ? "Solved" : "Worth another look"} />
                <span className="min-w-0 grow"><b>{q.studentName}</b><span className="block text-base text-soft">{q.misconception ?? "No mistake"}</span></span>
                <PenScore score={scoreOf(a)} />
                <svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="no-print shrink-0 transition-transform group-open:rotate-180" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <div className="grid gap-8 pt-3 pb-10 lg:grid-cols-2 print:grid-cols-2 print:gap-5 print:pb-5 print:[zoom:0.7]">
                <WorkSheet {...q} personality={q.personality as Personality} isCode={q.courseId.includes("computer-science")} paper={paperFor(q.courseId)} result={q} star={Boolean(a.coaching && Object.values(a.coaching.rubric).every((r) => r.met))} />
                <div className="space-y-5">
                  <p>{q.explanation}</p>
                  <p><b>Your answer:</b> {a.lineGuess === null ? "No mistake" : `Line ${a.lineGuess + 1}. ${a.misconceptionGuess}`}{a.hintUsed && <span className="text-soft"> (used a hint)</span>}</p>
                  {a.firstTry && <p><b>Your first try ({a.firstTry.score} of 4):</b> {a.firstTry.feedback}</p>}
                  <p><b>{a.firstTry ? `Your improved feedback (${a.feedbackScore} of 4)` : "Your feedback"}:</b> {a.feedback}</p>
                  {a.coaching && <CoachingCard coaching={a.coaching} clean={q.wrongLine === null} />}
                  {q.source === "seed" && <div className="no-print"><SendStudent id={q.id} name={q.studentName} /></div>}
                  {a.studentReply && <ChatLog name={q.studentName} messages={[{ from: "student", ...a.studentReply }, ...a.chat]} />}
                  {a.later && a.coaching && a.later.outcome === outcomeOf(a.coaching, a.chat) && <p className={`rounded-xl px-4 py-3 ${a.later.outcome === "stuck" ? "bg-goodwash" : "bg-mark"}`}><b>One week later:</b> {whyOf(a.later.outcome, q.studentName)} <span className="text-soft">New question: {a.later.prompt}</span></p>}
                </div>
              </div>
            </details>
          ))}
        </section>
        </div></div>
      </main>
    </>
  );
}

/** A red pen circle around the big score, drawn once the number has counted up, like the grade at the top of a test. */
function GradeCircle() {
  return (
    <svg className="grade-circle" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden>
      <path pathLength={1} d="M150 14C95 2 22 18 12 58C4 96 70 116 128 110C186 104 198 62 180 34C168 16 128 8 96 12" />
    </svg>
  );
}

/** A score written in pen, like in the grade book: green when it's strong, blue in the middle, red when it's worth another look. */
function PenScore({ score }: { score: number }) {
  const ink = score < 60 ? "var(--color-pen)" : score < 85 ? "var(--color-blue)" : "var(--color-good)";
  return <span className="gradebook-score hand-quick px-1" style={{ color: ink }}>{score}</span>;
}
