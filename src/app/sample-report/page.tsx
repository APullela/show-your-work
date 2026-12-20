import type { Metadata } from "next";
import { ScoreReport } from "@/components/score-report";
import { getTeacher } from "@/lib/auth";
import { sampleResults } from "@/lib/sample-report";

export const metadata: Metadata = { title: "Sample score report", description: "What a score report looks like after a few weeks of practice." };

/** Opens without an account, so anyone can see what they'd get. */
export default async function SampleReport() {
  const teacher = await getTeacher();
  const to = teacher && !teacher.isGuest ? "/setup" : teacher ? "/login?save=1" : "/login?mode=signup";
  return <ScoreReport name="Riley Park" results={sampleResults()} fixed={2} sample={to} />;
}
