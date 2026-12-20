import type { Bar } from "@/lib/report";

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={`font-display font-bold whitespace-nowrap ${value.length > 7 ? "text-3xl leading-tight" : "text-4xl"}`}>{value}</dd>
    </div>
  );
}

/** Labeled bars, 0 to 100. Every value is printed, so nothing depends on color or hover. */
export function Bars({ rows, showCourse }: { rows: Bar[]; showCourse?: boolean }) {
  return (
    <ul className="space-y-5">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-4">
            <span><b>{r.label}</b>{showCourse && <span className="block text-base text-soft">{r.detail}</span>}</span>
            <span className="text-right whitespace-nowrap"><b>{r.value}</b><span className="text-base text-soft"> · {r.count} {r.count === 1 ? "question" : "questions"}</span></span>
          </div>
          <div className="mark mt-2 h-3 rounded-full bg-[#e4e9fb]"><div className="grow-line h-full origin-left rounded-full bg-[#3346d3]" style={{ width: `${Math.max(r.value, 1)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Missed({ rows }: { rows: { label: string; missed: number; seen: number }[] }) {
  if (!rows.length) return <p className="text-soft">None so far. Nice work.</p>;
  return (
    <ol className="divide-y-2 divide-line">
      {rows.slice(0, 5).map((m) => (
        <li key={m.label} className="flex items-baseline justify-between gap-4 py-3 first:pt-0">
          <span>{m.label}</span><b className="whitespace-nowrap">spotted {m.seen - m.missed} of {m.seen}</b>
        </li>
      ))}
    </ol>
  );
}
