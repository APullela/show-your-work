import type { Badge } from "@/lib/report";
import { LOOK } from "./badges";
import { Tick } from "./coaching-card";
import { Sticker } from "./sticker";

type Row = { name: string; score: number; solved: boolean };

/** The session's results, printed like the exit ticket students hand in at the end of class. */
export function ExitTicket({ rows, stats, earned }: { rows: Row[]; stats: [label: string, value: string][]; earned: Badge[] }) {
  return (
    <div className="w-full max-w-md md:justify-self-end">
      <div className="ticket-slot" aria-hidden />
      <div className="ticket-window">
        <div className="ticket">
          <div className="ticket-paper">
            <h2 className="border-b-2 border-dashed border-ink pb-2 text-center text-2xl font-bold">Exit ticket</h2>
            <ul className="py-2">
              {rows.map((r, i) => (
                <li key={i} className="flex items-center gap-3 py-1.5"><Tick ok={r.solved} label={r.solved ? "Solved" : "Worth another look"} /><span className="grow">{r.name}</span><b>{r.score}</b></li>
              ))}
            </ul>
            <dl className="border-t-2 border-dashed border-ink pt-3">
              {stats.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-0.5"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>)}
            </dl>
            {earned.length > 0 && (
              <div className="mt-4 border-t-2 border-dashed border-ink pt-4">
                <p className="text-center font-bold">{earned.length === 1 ? "You earned a badge" : `You earned ${earned.length} badges`}</p>
                <ul className="flex flex-wrap justify-center gap-x-4 gap-y-3 pt-3">
                  {earned.map((b, i) => (
                    <li key={b.id} className="slap flex w-24 flex-col items-center text-center text-base leading-tight" style={{ animationDelay: `${2.1 + i * 0.25}s` }}>
                      <Sticker color={LOOK[b.id].color} size={68} tilt={i % 2 ? 6 : -7}><svg viewBox="0 0 24 24" width="30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={LOOK[b.id].icon} /></svg></Sticker>
                      <b className="pt-1.5">{b.name}</b>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
