import type { Metadata } from "next";
import Link from "next/link";
import { AccountNeeded } from "@/components/account-needed";
import { Classes, ScoreReport } from "@/components/score-report";
import { requireTeacher } from "@/lib/auth";
import { classResults } from "@/lib/classroom";
import { emailEnabled } from "@/lib/email";
import { getMistakes, getResults } from "@/lib/practice";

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

  return <ScoreReport name={teacher.name} results={results} classes={classes} fixed={missed.filter((m) => m.fixed).length} toFix={missed.filter((m) => !m.fixed).length} email={emailEnabled() ? { confirmed: teacher.confirmed } : undefined} />;
}
