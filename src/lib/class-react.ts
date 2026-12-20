import { outcomeOf, type Outcome } from "./later";
import type { Coaching } from "./types";

type Reaction = { text: string; mood: "happy" | "confused" | "neutral" };

const GROUP: Record<Outcome, { mood: Reaction["mood"]; lines: string[] }> = {
  stuck: { mood: "happy", lines: ["Oh wait. I see which part you mean.", "Ohh, I did that too. Let me redo it.", "Ok, I'm going to try that step again."] },
  told: { mood: "neutral", lines: ["Ok, I copied that down.", "Got it. But why is it that?", "So I just write what you wrote?"] },
  lost: { mood: "confused", lines: ["Which part do you mean?", "I checked it. It looks right to me.", "I'm not sure what to fix."] },
};

/**
 * What one student in a class does with the teacher's message. It follows from the saved key (who shares the idea),
 * who the message went to, and the coaching goals it met, so it needs no extra AI.
 */
export function reactionOf({ inGroup, gotMessage, isRight, place, coaching }: { inGroup: boolean; gotMessage: boolean; isRight: boolean; /** This student's place among the ones who share the idea */ place: number; coaching: Coaching }): Reaction | null {
  if (inGroup && !gotMessage) return { text: "Was that message for me too?", mood: "confused" };
  if (!inGroup && gotMessage) return isRight ? { text: "Wait, was mine wrong? I thought I had it.", mood: "confused" } : { text: "I don't think that's what I did.", mood: "confused" };
  if (!inGroup) return null;
  const { mood, lines } = GROUP[outcomeOf(coaching, [])];
  return { text: lines[place % lines.length], mood };
}
