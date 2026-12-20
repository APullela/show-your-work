import type { ClassDraft } from "./class-key";
import type { attempt, classAttempt, question } from "./schema";

type Result = { attempt: typeof attempt.$inferSelect; question: typeof question.$inferSelect };
type ClassResult = { attempt: typeof classAttempt.$inferSelect; set: { courseId: string; unitNumber: number } & ClassDraft };

/** One page spread: a misconception this teacher has met, with the line that showed it. */
export type Entry = {
  id: string;
  at: Date;
  courseId: string;
  unitNumber: number;
  misconception: string;
  /** One student, or everyone in a class who shared it */
  students: string[];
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

type Met = Omit<Entry, "times">;

const fromStudent = ({ attempt: a, question: q }: Result): Met[] =>
  !a.submittedAt || !q.misconception || q.wrongLine === null ? [] : [{
    at: a.submittedAt, id: a.id, courseId: q.courseId, unitNumber: q.unitNumber, misconception: q.misconception, students: [q.studentName], prompt: q.prompt,
    line: q.lines[q.wrongLine].trim(), lineNumber: q.wrongLine + 1, correction: q.correction?.trim() ?? null, explanation: q.explanation,
    feedback: a.feedback, goals: a.feedbackScore,
  }];

function fromClass({ attempt: a, set: s }: ClassResult): Met {
  const group = s.students.filter((x) => x.issue === "group");
  return {
    at: a.createdAt, id: a.id, courseId: s.courseId, unitNumber: s.unitNumber, misconception: s.misconception, students: group.map((x) => x.name), prompt: s.prompt,
    line: group[0].lines[s.wrongLine].trim(), lineNumber: s.wrongLine + 1, correction: s.correction, explanation: s.explanation,
    feedback: a.feedback, goals: a.feedbackScore,
  };
}

/** Every misconception once, newest first. Only work already answered, so it never spoils anything. */
export function notebook(results: Result[], classes: ClassResult[] = []): Entry[] {
  const pages = new Map<string, Entry>();
  const all = [...results.flatMap(fromStudent), ...classes.map(fromClass)].sort((a, b) => b.at.getTime() - a.at.getTime());
  for (const met of all) {
    const key = `${met.courseId}/${met.misconception}`;
    const page = pages.get(key);
    if (!page) {
      pages.set(key, { ...met, times: 1 });
      continue;
    }
    page.times += 1;
    // Keep the feedback that worked best, as long as it was about the same question.
    if ((met.goals ?? -1) > (page.goals ?? -1) && met.prompt === page.prompt) Object.assign(page, { feedback: met.feedback, goals: met.goals });
  }
  return [...pages.values()];
}
