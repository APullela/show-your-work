import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountNeeded } from "@/components/account-needed";
import { Avatar } from "@/components/avatar";
import { CountUp } from "@/components/effects";
import { PrintButton } from "@/components/print-button";
import { Bars, Missed, Stat } from "@/components/report-bits";
import { RemoveReport, ShareReport } from "@/components/share-report";
import { requireTeacher } from "@/lib/auth";
import { getResults } from "@/lib/practice";
import { byUnit, missedMisconceptions, summary } from "@/lib/report";
import { addedTeachers, sharing } from "@/lib/share";

export const metadata: Metadata = { title: "Grand score report" };

export default async function GrandReport() {
  const teacher = await requireTeacher("/dashboard/grand");
  if (teacher.isGuest) return <AccountNeeded />;
  const [added, mine] = await Promise.all([addedTeachers(teacher.id), sharing(teacher.id)]);
  const people = await Promise.all(
    [{ id: teacher.id, name: teacher.name }, ...added].map(async (p) => {
      const results = await getResults(p.id);
      return { ...p, isMe: p.id === teacher.id, results, total: summary(results) };
    }),
  );
  const all = people.flatMap((p) => p.results);
  const total = summary(all);
  const units = byUnit(all);
  const weak = units.filter((u) => u.value < 100);

  return (
    <>
      <main>
        <div className="under-nav dots bg-desk print:bg-white print:bg-none"><Paper />
          <div className="wrap grid gap-8 py-10 sm:py-14 md:grid-cols-[auto_1fr] md:items-end md:gap-16">
            <div>
              <Link href="/dashboard" className="link no-print mb-5">Back to my score report</Link>
              <h1 className="text-4xl font-bold">Grand score report</h1>
              {all.length ? <p className="pt-2 font-display text-8xl leading-none font-extrabold"><CountUp to={total.score} /><span className="text-3xl font-bold"> / 100</span></p> : <p className="max-w-sm pt-4 text-lg">There&apos;s no score yet. Help a student, or add a score report from another account.</p>}
            </div>
            <dl className="tiles">
              <Stat label="Score reports" value={String(people.length)} />
              <Stat label="Students helped" value={String(all.length)} />
              <Stat label="Found the line" value={all.length ? `${total.line}%` : "–"} />
            </dl>
          </div>
        </div>
        <div className="dots bg-mark print:bg-white print:bg-none"><Paper scene="school" />
        <div className="wrap space-y-5 py-10">
          <ShareReport start={mine} />
          <section className="panel">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5"><h2 className="text-2xl font-bold">Who&apos;s in this report</h2>{all.length > 0 && <span className="no-print"><PrintButton /></span>}</div>
            <ul className="space-y-3">
              {people.map((p) => (
                <li key={p.id} className="flex min-h-16 items-center gap-4 rounded-2xl bg-wash px-4 py-3">
                  <Avatar name={p.name} size={44} mood="happy" />
                  <span className="min-w-0 grow"><b className="wrap-anywhere">{p.name}</b>{p.isMe && " (you)"}<span className="block text-base text-soft">{p.results.length} {p.results.length === 1 ? "student" : "students"} helped</span></span>
                  <b className="font-display text-3xl">{p.results.length ? p.total.score : "–"}</b>
                  {!p.isMe && <RemoveReport teacherId={p.id} name={p.name} />}
                </li>
              ))}
            </ul>
          </section>
          {all.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2">
              <section className="panel"><h2 className="pb-5 text-2xl font-bold">{weak.length ? "Work on these together" : "Score by unit"}</h2><Bars rows={(weak.length ? weak : units).slice(0, 6)} showCourse /></section>
              <section className="panel"><h2 className="pb-5 text-2xl font-bold">Misconceptions to review</h2><Missed rows={missedMisconceptions(all)} /></section>
            </div>
          )}
        </div>
        </div>
      </main>
    </>
  );
}
