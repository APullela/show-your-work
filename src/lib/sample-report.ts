import seeds from "../../data/seed-questions.json";
import type { Result } from "./practice";
import type { Coaching } from "./types";

const DAY = 86_400_000;
const met = (on: boolean) => ({ met: on, why: "" });

/**
 * Each session: how many days ago, the course, the unit of each student, then how it went.
 * L: found the line. N: also named the idea. x: missed both. The number is how many of the four feedback goals were met.
 */
const SESSIONS: [daysAgo: number, courseId: string, students: string][] = [
  [23, "ap-biology", "3x1 1L2 5x2 8L1 7N2"],
  [20, "algebra-1", "1L2 2x2 3N2 4L3"],
  [16, "ap-biology", "4L2 2N3 6x2 7N3 3L2"],
  [11, "ap-biology", "5L3 8N3 1N2 2N4"],
  [8, "algebra-1", "2N3 3N3 1N4 4L3"],
  [2, "ap-biology", "6L3 3N4 7N4 4N3 8N4"],
  [1, "algebra-1", "3N4 2N4 4N3"],
  [0, "ap-biology", "1N4 5N3 6L3 2N4"],
];

/** A made-up teacher's results, so anyone can see what a score report looks like. It only has what the report reads. */
export function sampleResults(now = new Date()): Result[] {
  return SESSIONS.flatMap(([ago, courseId, students], n) => {
    const start = now.getTime() - ago * DAY - 40 * 60_000;
    const used = new Map<number, number>();
    return students.split(" ").map((code, i) => {
      const [unitNumber, how, goals] = [Number(code[0]), code[1], Number(code[2])];
      const pool = seeds.filter((q) => q.courseId === courseId && q.unitNumber === unitNumber && q.wrongLine !== null);
      const seen = used.get(unitNumber) ?? 0;
      used.set(unitNumber, seen + 1);
      const question = pool[(n + seen) % pool.length];
      // Most people find a kind tone first and the guiding question last.
      const coaching: Coaching = { tip: "", rubric: { encouraging: met(goals > 0), pointsToStep: met(goals > 1), withholdsAnswer: met(goals > 2), asksQuestion: met(goals > 3) } };
      const createdAt = new Date(start + i * 5 * 60_000);
      return {
        question,
        practice: { id: `sample-${n}`, courseId, createdAt: new Date(start) },
        attempt: { practiceId: `sample-${n}`, createdAt, submittedAt: new Date(createdAt.getTime() + (3 + (i % 2)) * 60_000), lineCorrect: how !== "x", misconceptionCorrect: how === "N", feedbackScore: goals, coaching, hintUsed: false },
      } as unknown as Result;
    });
  });
}
