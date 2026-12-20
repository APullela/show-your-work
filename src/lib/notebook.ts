import type { attempt, question } from "./schema";

type Result = { attempt: typeof attempt.$inferSelect; question: typeof question.$inferSelect };

/** One page spread: a misconception this teacher has met, with the line that showed it. */
export type Entry = {
  id: string;
  courseId: string;
  unitNumber: number;
  misconception: string;
  student: string;
  prompt: string;
  line: string;
  lineNumber: number;
  correction: string | null;
  explanation: string;
  feedback: string | null;
  /** Feedback goals met, out of 4 */
  goals: number | null;
  times: number;
};

/** Every misconception once, newest first. Only students already answered, so it never spoils one. */
export function notebook(results: Result[]): Entry[] {
  const pages = new Map<string, Entry>();
  const answered = results
    .filter((r) => r.attempt.submittedAt && r.question.misconception && r.question.wrongLine !== null)
    .sort((a, b) => b.attempt.submittedAt!.getTime() - a.attempt.submittedAt!.getTime());
  for (const { attempt: a, question: q } of answered) {
    const key = `${q.courseId}/${q.misconception}`;
    const page = pages.get(key);
    if (!page) {
      pages.set(key, {
        id: a.id, courseId: q.courseId, unitNumber: q.unitNumber, misconception: q.misconception!, student: q.studentName, prompt: q.prompt,
        line: q.lines[q.wrongLine!].trim(), lineNumber: q.wrongLine! + 1, correction: q.correction?.trim() ?? null, explanation: q.explanation,
        feedback: a.feedback, goals: a.feedbackScore, times: 1,
      });
      continue;
    }
    page.times += 1;
    // Keep the feedback that worked best, as long as it was about the same question.
    if ((a.feedbackScore ?? -1) > (page.goals ?? -1) && q.prompt === page.prompt) Object.assign(page, { feedback: a.feedback, goals: a.feedbackScore });
  }
  return [...pages.values()];
}
