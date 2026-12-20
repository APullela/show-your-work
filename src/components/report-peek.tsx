import Link from "next/link";
import { byUnit, summary, trend } from "@/lib/report";
import { sampleResults } from "@/lib/sample-report";

/** A small look at the sample score report. The whole paper opens it. */
export function ReportPeek() {
  const results = sampleResults();
  const scores = trend(results).map((s) => s.score);
  return (
    <Link href="/sample-report" className="lift raised block rounded-3xl border-2 border-ink bg-white p-6 sm:p-7 lg:rotate-2">
      <span className="flex items-start justify-between gap-4">
        <span><b className="block font-display text-2xl leading-tight">Riley&apos;s score report</b><span className="text-soft">A sample, after {results.length} students</span></span>
        <b className="font-display text-5xl leading-none">{summary(results).score}</b>
      </span>
      <span className="flex h-28 items-end gap-2 pt-5" role="img" aria-label={`Scores go up, from ${scores[0]} to ${scores.at(-1)}`}>
        {scores.map((s, i) => <span key={i} className="mark grow rounded-t-md bg-[#3346d3]" style={{ height: `${Math.max(s, 4)}%` }} />)}
      </span>
      <span className="block border-t-2 border-ink pt-1 text-base text-soft">Score per session</span>
      <span className="block pt-4">
        {byUnit(results).slice(0, 2).map((u) => <span key={u.key} className="flex justify-between gap-4 border-b-2 border-line py-2"><span>{u.label}</span><b>{u.value}</b></span>)}
      </span>
      <span className="link mt-5">See the whole sample</span>
    </Link>
  );
}
