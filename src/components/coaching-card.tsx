import { LiquidHeart } from "./effects";
import type { Coaching, RubricKey } from "@/lib/types";

const LABELS: Record<RubricKey, [mistake: string, clean: string]> = {
  withholdsAnswer: ["Lets them do the thinking", "Doesn't invent a mistake"],
  pointsToStep: ["Points to the right step", "Names something specific"],
  asksQuestion: ["Asks a guiding question", "Asks a question that goes further"],
  encouraging: ["Encouraging tone", "Encouraging tone"],
};

export function Tick({ ok, label }: { ok: boolean; label?: string }) {
  return (
    <span role="img" aria-label={label ?? (ok ? "Yes" : "Not yet")} className={`tick-in pulse-once grid size-7 shrink-0 place-items-center rounded-full text-white ${ok ? "bg-good" : "bg-pen"}`}>
      <svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={ok ? "M5 13l5 5L19 7" : "M7 7l10 10M17 7L7 17"} />
      </svg>
    </span>
  );
}

export function CoachingCard({ coaching, clean }: { coaching: Coaching; clean: boolean }) {
  const met = Object.values(coaching.rubric).filter((r) => r.met).length;
  return (
    <div>
      <div className="flex items-center gap-3 pb-4">
        <LiquidHeart met={met} />
        <p className="text-lg font-bold">{met === 4 ? "This would really help a student" : met >= 2 ? "Good start" : "This needs more to be useful"}</p>
      </div>
      <ul className="space-y-3">
        {(Object.keys(LABELS) as RubricKey[]).map((key) => {
          const item = coaching.rubric[key];
          return (
            <li key={key} className="flex gap-3">
              <Tick ok={item.met} />
              <p><b>{LABELS[key][clean ? 1 : 0]}.</b> <span className="text-soft">{item.why}</span></p>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 rounded-xl bg-mark px-4 py-3"><b>Try this:</b> {coaching.tip}</p>
    </div>
  );
}
