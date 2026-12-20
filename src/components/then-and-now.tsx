import type { Growth } from "@/lib/report";

/** The first answers next to the latest ones. The open dot is then, the filled one is now. */
export function ThenAndNow({ growth: { size, harder, rows } }: { growth: Growth }) {
  const best = [...rows].sort((a, b) => b.now - b.then - (a.now - a.then))[0];
  const gain = best.now - best.then;
  return (
    <section className="panel md:col-span-2">
      <h2 className="text-2xl font-bold">Then and now</h2>
      <p className="pt-2 text-lg">
        {gain > 0 ? <>You went from {best.then}% to <b>{best.now}%</b> at {best.doing}.</> : "You're holding steady so far."} {harder && "The students got harder to read along the way, too."}
      </p>
      <ul className="space-y-5 pt-6">
        {rows.map(({ label, then, now }) => (
          <li key={label} className="grid items-center gap-x-6 gap-y-1 sm:grid-cols-[13rem_1fr_8rem]">
            <b>{label}</b>
            <span className="relative mx-2.5 h-6" aria-hidden>
              <span className="mark absolute inset-x-0 top-2.5 h-1 rounded-full bg-line" />
              <span className={`mark grow-line absolute top-2 h-2 rounded-full ${now >= then ? "bg-[#7fdfae]" : "bg-[#ffab73]"}`} style={{ left: `${Math.min(then, now)}%`, width: `${Math.abs(now - then)}%`, transformOrigin: now >= then ? "left" : "right" }} />
              <span className="absolute top-0.5 size-5 -translate-x-1/2 rounded-full border-3 border-ink bg-white" style={{ left: `${then}%` }} />
              <span className="absolute top-0.5 size-5 -translate-x-1/2 rounded-full bg-ink forced-colors:border-[10px]" style={{ left: `${now}%` }} />
            </span>
            <span className="whitespace-nowrap tabular-nums sm:text-right">{then}% <span aria-hidden>→</span><span className="sr-only">then, now</span> <b>{now}%</b></span>
          </li>
        ))}
      </ul>
      <p className="pt-5 text-base text-soft">Open dot: your first {size} students. Filled dot: your latest {size}.</p>
    </section>
  );
}
