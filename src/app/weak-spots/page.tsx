import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { AgainButton } from "@/components/again-button";
import { Tick } from "@/components/coaching-card";
import { ModeSwitch } from "@/components/mode-switch";
import { aiEnabled } from "@/lib/ai/client";
import { getTeacher } from "@/lib/auth";
import { getCourse, unitName } from "@/lib/courses";
import { CATEGORY_COLOR } from "@/lib/looks";
import { FRESH_PER_SESSION, getMistakes, getResults, QUESTIONS_PER_SESSION } from "@/lib/practice";
import { byUnit } from "@/lib/report";

export const metadata: Metadata = { title: "Weak spots" };

const SHOWN = 4;
/** Shown before there's anything to fix */
const EXAMPLE: [idea: string, note: string, isFixed: boolean][] = [
  ["Adds the tops and the bottoms when adding fractions", "You missed it, so it comes back on a new student", false],
  ["Thinks atoms get larger when they're heated", "You missed it, so it comes back on a new student", false],
  ["Gives the topic instead of the theme", "Fixed. You spotted it the second time", true],
];

/** What the fix button says. Its spoken label starts with the same words, so voice control finds it. */
function fixText(size: number, shown: number) {
  return size === 1 ? "Fix this one" : shown === size ? `Fix these ${size}` : `Fix ${size} of these`;
}

export default async function WeakSpots() {
  const teacher = await getTeacher();
  const [results, all] = teacher ? await Promise.all([getResults(teacher.id), getMistakes(teacher.id)]) : [[], []];
  const open = all.filter((m) => !m.fixed);
  const fixed = all.filter((m) => m.fixed);
  const missedIn = [...new Set(open.map((m) => m.courseId))];
  // The course practiced last comes first.
  const practiced = [...new Set(results.map((r) => r.question.courseId).reverse())];

  return (
    <>
      <main className="under-nav dots grow bg-mark"><Paper scene="school" />
        <div className="wrap py-10 sm:py-14">
          <ModeSwitch mode="weak" />
          <h1 className="text-4xl font-bold sm:text-5xl">Work on your weak spots</h1>
          {!results.length ? (
            <div className="grid items-start gap-x-14 gap-y-10 pt-8 lg:grid-cols-2">
              <div className="pop-card bg-white">
                <h2 className="text-2xl font-bold">Nothing here yet</h2>
                <p className="pt-2 pb-6 text-lg">Help a few students first. Anything you miss will show up here so you can fix it.</p>
                <Link href="/setup" className="btn">Start practicing</Link>
              </div>
              <div className="panel">
                <h2 className="pb-2 text-2xl font-bold">How it will look</h2>
                <ul className="divide-y-2 divide-line">
                  {EXAMPLE.map(([idea, note, isFixed]) => (
                    <li key={idea} className="flex items-center gap-4 py-3.5"><Tick ok={isFixed} label={isFixed ? "Fixed" : "To fix"} /><span><b>{idea}</b><span className="block text-base text-soft">{note}</span></span></li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <>
              <section className="pt-10">
                <h2 className="text-3xl font-bold">Fix my mistakes</h2>
                <p className="max-w-2xl pt-2 text-lg">The ideas you missed come back in mixed order. Solve one and it moves to your fixed list.</p>
                {missedIn.length ? (
                  <ul className="grid items-start gap-6 pt-6 lg:grid-cols-2">
                    {missedIn.map((id) => {
                      const course = getCourse(id)!;
                      const rows = open.filter((m) => m.courseId === id);
                      const size = Math.min(rows.length, QUESTIONS_PER_SESSION);
                      return (
                        <li key={id} className="pop-card bg-white">
                          <h3 className="text-xl font-bold"><span className="mr-2 inline-block size-4 rounded-full border-2 border-ink align-baseline" style={{ background: CATEGORY_COLOR[course.category] }} aria-hidden />{course.name}</h3>
                          <ul className="divide-y-2 divide-line pt-2 pb-5">
                            {rows.slice(0, SHOWN).map((m) => (
                              <li key={`${m.unitNumber}${m.misconception}`} className="py-3"><b>{m.misconception}</b><span className="block text-base text-soft">{unitName(course, m.unitNumber)}</span></li>
                            ))}
                            {rows.length > SHOWN && <li className="pt-3 text-soft">and {rows.length - SHOWN} more</li>}
                          </ul>
                          <AgainButton courseId={id} unitNumber={null} mode="fix" label={`${fixText(size, rows.length)} in ${course.name}`}>{fixText(size, rows.length)}</AgainButton>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-6 inline-flex items-center gap-3 rounded-2xl border-2 border-ink bg-white px-5 py-4 text-lg font-bold"><Tick ok label="Done" /> You have nothing left to fix.</p>
                )}
              </section>

              {teacher?.isGuest && (
                <section className="pt-14">
                  <h2 className="text-3xl font-bold">New questions made for you</h2>
                  <div className="pop-card mt-6 max-w-xl bg-white">
                    <p className="text-lg">With a free account, AI writes new students aimed at your lowest units. As a guest you get the starter questions.</p>
                    <Link href="/login?save=1&next=/weak-spots" className="btn mt-5">Create a free account</Link>
                  </div>
                </section>
              )}

              {aiEnabled() && !teacher?.isGuest && (
                <section className="pt-14">
                  <h2 className="text-3xl font-bold">New questions made for you</h2>
                  <p className="max-w-2xl pt-2 text-lg">AI writes {FRESH_PER_SESSION} new students aimed at your lowest units. Each one can take up to a minute. If the AI is busy, you get one from the question bank.</p>
                  <ul className="grid items-start gap-6 pt-6 lg:grid-cols-2">
                    {practiced.slice(0, SHOWN).map((id) => {
                      const course = getCourse(id)!;
                      const weakest = byUnit(results.filter((r) => r.question.courseId === id)).slice(0, 2).filter((u, i) => !i || u.value < 100);
                      return (
                        <li key={id} className="pop-card" style={{ background: CATEGORY_COLOR[course.category] }}>
                          <h3 className="text-xl font-bold">{course.name}</h3>
                          <ul className="space-y-2 pt-3 pb-5">
                            {weakest.map((u) => <li key={u.key} className="flex items-baseline justify-between gap-4 rounded-xl border-2 border-ink px-4 py-2" style={{ background: `linear-gradient(90deg, ${u.value < 60 ? "#ffd0dc" : u.value < 85 ? "#ffe7a3" : "#c9f2dd"} ${u.value}%, #fff ${u.value}%)` }}><span>{u.label}</span><b>{u.value}</b></li>)}
                          </ul>
                          <AgainButton courseId={id} unitNumber={null} mode="fresh" label={`Write me new ones for ${course.name}`}>Write me new ones</AgainButton>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {fixed.length > 0 && (
                <section className="pt-14">
                  <h2 className="text-3xl font-bold">Fixed</h2>
                  <ul className="grid gap-3 pt-5 lg:grid-cols-2">
                    {fixed.slice(0, 12).map((m) => (
                      <li key={`${m.courseId}${m.unitNumber}${m.misconception}`} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-md">
                        <Tick ok label="Fixed" /><span><b>{m.misconception}</b><span className="block text-base text-soft">{getCourse(m.courseId)!.name}</span></span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
