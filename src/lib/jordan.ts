import { quickCoach } from "./quick-coach";
import type { Mood } from "./types";

export type Reaction = { answer: string; mood: Mood; after: string; tip?: string; met: boolean[] };

const WORK = {
  lines: ["The outside is something to the 5th.", "The inside is 3x² + 1.", "dy/dx = 5(3x² + 1)⁴", "Done!"],
  wrongLine: 2, correction: "dy/dx = 5(3x² + 1)⁴ · 6x", studentName: "Jordan", personality: "rushed" as const,
};

/** How Jordan on the front page reacts to a visitor's own words. It uses the simple rules, so it's instant and costs nothing. */
export function askJordan(feedback: string): Reaction {
  const { rubric, tip } = quickCoach({ ...WORK, feedback });
  const tells = !rubric.withholdsAnswer.met || /\b(30|6)\s*x\b/i.test(feedback);
  // A visitor may name the idea and not the line number.
  const points = rubric.pointsToStep.met || /\b(inside|inner|chain rule)\b|3x/i.test(feedback);
  const met = [!tells, points, rubric.asksQuestion.met, rubric.encouraging.met];
  const count = met.filter(Boolean).length;
  if (tells) return { met, mood: "neutral", answer: "Oh. Okay, I'll write that down.", after: "Jordan has the answer, but may make the same mistake on the next one.", tip: "Try again without the answer. What could you ask about the inside?" };
  if (points && count >= 3) return { met, mood: "happy", answer: "Oh, the inside changes too. So I need its derivative. Times 6x!", after: count === 4 ? "Jordan fixed it, and you never gave the answer away." : "That got Jordan unstuck.", tip: count === 4 ? undefined : !met[2] ? "End with a question to get all four." : "Say one thing Jordan did well to get all four." };
  return { met, mood: "confused", answer: points ? "I looked there. What's wrong with it?" : "I read it again. Which part do you mean?", after: points ? "Jordan knows where to look, but not what to think about." : "Jordan doesn't know where to look yet.", tip };
}
