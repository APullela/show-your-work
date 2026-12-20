import { Tick } from "./coaching-card";

type Row = { name: string; score: number; solved: boolean };

/** The session's results, printed like the exit ticket students hand in at the end of class. */
export function ExitTicket({ rows, stats }: { rows: Row[]; stats: [label: string, value: string][] }) {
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
          </div>
        </div>
      </div>
    </div>
  );
}
