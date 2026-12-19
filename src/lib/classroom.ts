import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import sets from "../../data/class-sets.json";
import { aiEnabled } from "./ai/client";
import { grade } from "./ai/prompts";
import { getCourse, unitName } from "./courses";
import { getDb } from "./db";
import { goalsMet, Problem } from "./practice";
import { classAttempt } from "./schema";
import type { ClassResult, PublicClass } from "./types";

const find = (id: string) => sets.find((s) => s.id === id);
type ClassSet = (typeof sets)[number];
const contextOf = (s: ClassSet) => {
  const course = getCourse(s.courseId)!;
  return `${course.name} · ${unitName(course, s.unitNumber)}`;
};

/** The list page. Nothing here hints at the answers. */
export const listClasses = () =>
  sets.map((s) => ({ id: s.id, course: getCourse(s.courseId)!, context: contextOf(s), prompt: s.prompt, names: s.students.map((x) => x.name) }));

export const courseOfClass = (id: string) => getCourse(find(id)?.courseId ?? "");

export function getClass(id: string): PublicClass | undefined {
  const s = find(id);
  return s && {
    id: s.id,
    context: contextOf(s),
    prompt: s.prompt,
    students: s.students.map(({ name, lines }) => ({ name, lines })),
    options: [...s.options].sort(),
    isCode: s.courseId.includes("computer-science"),
  };
}

export async function submitClass(userId: string, answer: { setId: string; picked: number[]; misconception: string; feedback: string }): Promise<ClassResult> {
  const s = find(answer.setId);
  if (!s) throw new Problem("We couldn't find that class.", 404);
  const picked = [...new Set(answer.picked)].sort();
  if (picked.length < 2 || picked.some((i) => i >= s.students.length)) throw new Problem("Pick at least two students.");
  if (!s.options.includes(answer.misconception)) throw new Problem("Please pick a misconception from the list.");
  const sorted = s.students.filter((x, i) => (x.issue === "group") === picked.includes(i)).length;
  const misconceptionCorrect = answer.misconception === s.misconception;
  const attemptId = randomUUID();
  await (await getDb()).insert(classAttempt).values({
    id: attemptId, userId, setId: s.id, picked, misconceptionGuess: answer.misconception, feedback: answer.feedback, sorted, misconceptionCorrect,
  });
  return {
    attemptId, sorted, misconceptionCorrect,
    misconception: s.misconception, explanation: s.explanation, correction: s.correction,
    issues: s.students.map((x) => x.issue),
    aiEnabled: aiEnabled(),
  };
}

const names = new Intl.ListFormat("en", { type: "conjunction" });

/** Coaches the message to the group, with the same four goals as feedback to one student. */
export async function coachClass(userId: string, attemptId: string) {
  const db = await getDb();
  const [row] = await db.select().from(classAttempt).where(and(eq(classAttempt.id, attemptId), eq(classAttempt.userId, userId)));
  const s = row && find(row.setId);
  if (!s) throw new Problem("We couldn't find that answer.", 404);
  if (row.coaching) return row.coaching;
  const group = s.students.filter((x) => x.issue === "group");
  const coaching = await grade(
    {
      course: getCourse(s.courseId)!.name,
      prompt: s.prompt,
      lines: group[0].lines,
      wrongLine: s.wrongLine,
      misconception: s.misconception,
      explanation: s.explanation,
      studentName: names.format(group.map((x) => x.name)),
      personality: "careful",
      feedback: row.feedback,
      correction: s.correction,
    },
    userId,
  );
  await db.update(classAttempt).set({ coaching, feedbackScore: goalsMet(coaching) }).where(eq(classAttempt.id, attemptId));
  return coaching;
}

/** Newest first, with the details the score report needs. */
export async function classResults(userId: string) {
  const rows = await (await getDb()).select().from(classAttempt).where(eq(classAttempt.userId, userId)).orderBy(desc(classAttempt.createdAt));
  return rows.flatMap((row) => {
    const s = find(row.setId);
    return s ? [{ ...row, prompt: s.prompt, context: contextOf(s) }] : [];
  });
}
