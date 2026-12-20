import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountNeeded } from "@/components/account-needed";
import { ReportPeek } from "@/components/report-peek";
import { Classes, ScoreReport } from "@/components/score-report";
import { requireTeacher } from "@/lib/auth";
import { classResults } from "@/lib/classroom";
import { emailEnabled } from "@/lib/email";
import { getMistakes, getResults } from "@/lib/practice";

export const metadata: Metadata = { title: "Score report" };

export default async function Dashboard() {
  const teacher = await requireTeacher("/dashboard");
  if (teacher.isGuest) return <AccountNeeded />;
  const [results, classes, missed] = await Promise.all([getResults(teacher.id), classResults(teacher.id), getMistakes(teacher.id)]);

  if (!results.length) {
    return (
      <>
        <main className="under-nav dots grow bg-desk"><Paper scene="school" />
          <div className="wrap py-10 sm:py-14">
            <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
            <div className="pop-card bg-white sm:p-9">
              <h1 className="text-4xl font-bold">Your score report will show up here</h1>
              <p className="pt-4 text-lg">Help one student and you&apos;ll see your score, your strongest units and what to work on next.</p>
              <div className="flex flex-wrap gap-3 pt-6"><Link href="/setup" className="btn">Start practicing</Link><Link href="/dashboard/grand" className="btn btn-quiet">Grand score report</Link></div>
            </div>
            <ReportPeek />
            </div>
            {classes.length > 0 && <div className="panel mt-9"><Classes rows={classes} /></div>}
          </div>
        </main>
      </>
    );
  }

  return <ScoreReport name={teacher.name} results={results} classes={classes} fixed={missed.filter((m) => m.fixed).length} toFix={missed.filter((m) => !m.fixed).length} email={emailEnabled() ? { confirmed: teacher.confirmed } : undefined} />;
}
