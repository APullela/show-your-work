import type { ChatMessage, Coaching } from "./types";

export type Outcome = "stuck" | "told" | "lost";

/** Did the idea stick? It comes from the coaching the teacher already got, so the AI doesn't decide it. */
export function outcomeOf({ rubric }: Coaching, chat: ChatMessage[]): Outcome {
  if (!rubric.withholdsAnswer.met) return "told";
  const helpful = rubric.pointsToStep.met && Object.values(rubric).filter((r) => r.met).length >= 2;
  return helpful || chat.findLast((m) => m.from === "student")?.understood ? "stuck" : "lost";
}

export const whyOf = (outcome: Outcome, name: string) =>
  ({
    stuck: `You let ${name} work it out, so the idea stuck.`,
    told: `${name} remembered your answer, but not why it works. So the same idea came back.`,
    lost: `${name} never found out what was wrong, so the same idea came back.`,
  })[outcome];
