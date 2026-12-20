import { dayOf } from "@/lib/today";

const WEEKS = 12;
const COLORS = ["#ffd23f", "#ff9fb8", "#7fdfae", "#8ec5ff", "#ffab73", "#c0aaff"];
const NAMES = ["S", "M", "T", "W", "T", "F", "S"];

/** A wall chart like the ones in classrooms: a star for every day with practice. Days are in Eastern time, like the streak. */
export function Attendance({ dates, now = new Date() }: { dates: Date[]; now?: Date }) {
  const today = dayOf(now);
  const days = new Set(dates.map(dayOf));
  // Day 0 was a Thursday, so this finds the Sunday that starts the first week on the chart.
  const first = today - ((today + 4) % 7) - (WEEKS - 1) * 7;
  const stars = [...days].filter((d) => d >= first && d <= today).length;
  return (
    <div className="inline-block max-w-full rounded-2xl border-2 border-ink bg-mark p-4 sm:p-5" role="img" aria-label={`You practiced on ${stars} ${stars === 1 ? "day" : "days"} in the last ${WEEKS} weeks`}>
      <div className="flex gap-1 sm:gap-1.5 print:gap-1" aria-hidden>
        <div className="grid gap-1 pr-1 text-base leading-none font-bold sm:gap-1.5 print:gap-1">{NAMES.map((n, i) => <span key={i} className="grid h-5 place-items-center sm:h-7 print:h-4">{n}</span>)}</div>
        {Array.from({ length: WEEKS }, (_, w) => (
          <div key={w} className={`grid gap-1 sm:gap-1.5 print:gap-1 ${w < 3 ? "max-[430px]:hidden" : ""}`}>
            {NAMES.map((_, d) => {
              const day = first + w * 7 + d;
              const here = days.has(day);
              return (
                <span key={d} className={`grid size-5 place-items-center rounded-sm sm:size-7 print:size-4 ${day > today ? "opacity-0" : "bg-white"} ${day === today ? "outline-2 outline-ink" : ""}`}>
                  {here && <svg viewBox="0 0 24 24" className="star size-full" style={{ animationDelay: `${w * 40 + d * 25}ms`, rotate: `${((day * 37) % 40) - 20}deg` }}><path d="M12 2.500l2.900 6.200 6.800.800-5 4.600 1.300 6.700L12 17.500l-6 3.300 1.300-6.700-5-4.600 6.800-.800z" fill={COLORS[day % COLORS.length]} stroke="#1c1d3b" strokeWidth="1.500" strokeLinejoin="round" /></svg>}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
