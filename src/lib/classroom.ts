import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import sets from "../../data/class-sets.json";
import seeds from "../../data/seed-questions.json";
import { NEEDS_ACCOUNT } from "./access";
import { missRate } from "./adaptive";
import { generateClass, verifyClass } from "./ai/class-prompts";
import { aiEnabled } from "./ai/client";
import { grade } from "./ai/prompts";
import type { ClassDraft } from "./class-key";
import { courses, getCourse, getMisconceptions, unitName, type Course } from "./courses";
import { getDb } from "./db";
import { listNames } from "./names";
import { courseHistory, fiveOf, goalsMet, isGuest, mostNeeded, Problem, tryToCreate } from "./practice";
import { classAttempt, classSet } from "./schema";
import { classScoreOf } from "./score";
import { MAX_RETRIES, type ClassResult, type PublicClass, type Retry } from "./types";
import { shuffle } from "./weak-spots";

const NAMES = [...new Set(seeds.map((q) => q.studentName))];

export type ClassSet = { id: string; courseId: string; unitNumber: number; byAi: boolean; madeFor: string | null } & ClassDraft;
const starters: ClassSet[] = sets.map((s) => ({ ...s, byAi: false, madeFor: null }));
const asSet = (row: typeof classSet.$inferSelect): ClassSet => ({ ...row, byAi: true });

/** The handwritten classes, and the ones AI wrote, which come with a free account. */
async function find(id: string, userId: string): Promise<ClassSet | undefined> {
  const starter = starters.find((s) => s.id === id);
  if (starter) return starter;
  const [row] = await (await getDb()).select().from(classSet).where(eq(classSet.id, id));
  return row && !(await isGuest(userId)) ? asSet(row) : undefined;
}

const contextOf = (s: ClassSet) => {
  const course = getCourse(s.courseId)!;
  return `${course.name} · ${unitName(course, s.unitNumber)}`;
};

/** One card per course: its classes, how many are done, and which one is next. Nothing here hints at the answers. */
/** Without a user, the handwritten classes. */
export async function listClasses(userId?: string) {
  const best = new Map<string, number>();
  const tried = !userId ? [] : await (await getDb()).select().from(classAttempt).where(eq(classAttempt.userId, userId));
  for (const r of tried) best.set(r.setId, Math.max(best.get(r.setId) ?? 0, classScoreOf(r)));
  const written = !userId || (await isGuest(userId)) ? [] : (await (await getDb()).select().from(classSet).where(or(eq(classSet.madeFor, userId), inArray(classSet.id, [...best.keys(), ""])))).map(asSet);
  const byCourse = Map.groupBy([...starters, ...written], (s) => s.courseId);
  return courses.filter((c) => byCourse.has(c.id)).map((course) => {
    const all = byCourse.get(course.id)!;
    const left = all.filter((s) => !best.has(s.id));
    // With none left, the one that went worst is the one to do again.
    const next = left[0] ?? all.toSorted((a, b) => best.get(a.id)! - best.get(b.id)!)[0];
    return { course, total: all.length, done: all.length - left.length, next: { id: next.id, prompt: next.prompt, names: next.students.map((x) => x.name), best: best.get(next.id) } };
  });
}

/** Every class this teacher has answered, with its key. */
export async function getClassResults(userId: string) {
  const db = await getDb();
  const tried = await db.select().from(classAttempt).where(eq(classAttempt.userId, userId));
  const written = (await db.select().from(classSet).where(inArray(classSet.id, [...tried.map((a) => a.setId), ""]))).map(asSet);
  return tried.flatMap((attempt) => {
    const set = [...starters, ...written].find((s) => s.id === attempt.setId);
    return set ? [{ attempt, set }] : [];
  });
}

export async function getClass(userId: string, id: string): Promise<PublicClass | undefined> {
  const s = await find(id, userId);
  return s && {
    id: s.id,
    courseId: s.courseId,
    courseName: getCourse(s.courseId)!.name,
    byAi: s.byAi,
    context: contextOf(s),
    prompt: s.prompt,
    students: s.students.map(({ name, lines }) => ({ name, lines })),
    options: [...s.options].sort(),
    isCode: s.courseId.includes("computer-science"),
  };
}

/** AI classes in this course that this teacher hasn't done. Anything written for them comes first. */
async function unseen(userId: string, courseId: string) {
  const db = await getDb();
  const done = new Set((await db.select({ id: classAttempt.setId }).from(classAttempt).where(eq(classAttempt.userId, userId))).map((r) => r.id));
  const written = await db.select().from(classSet).where(eq(classSet.courseId, courseId));
  return {
    starters: starters.filter((s) => s.courseId === courseId && !done.has(s.id)),
    written: written.filter((s) => !done.has(s.id)).sort((a, b) => Number(b.madeFor === userId) - Number(a.madeFor === userId)),
    all: [...starters.filter((s) => s.courseId === courseId), ...written],
  };
}

/** AI writes a class aimed at this teacher's weak units. Saved only if the second check agrees. */
async function createClass(userId: string, course: Course, all: { prompt: string; unitNumber: number; misconception: string }[]) {
  const { past } = await courseHistory(userId, course.id);
  const unit = mostNeeded(course.units, (u) => missRate(past.filter((p) => p.unitNumber === u.number)));
  const used = all.filter((s) => s.unitNumber === unit.number).map((s) => s.misconception);
  const list = getMisconceptions(course.id, unit.number);
  // One that no class in this unit has shared yet is always among the five.
  const options = list && fiveOf(list, shuffle(list).find((o) => !used.includes(o)));
  const names = shuffle(NAMES).slice(0, 5);
  const written = await generateClass({ course, unit, names, used, options, avoid: all.filter((s) => s.unitNumber === unit.number).slice(-5).map((s) => s.prompt), like: shuffle(starters.filter((s) => s.courseId !== course.id))[0], userId });
  const draft = written && (await verifyClass(written, course, userId));
  if (!draft) return undefined;
  // Mixed up again, so the order the AI wrote them in gives nothing away.
  const id = randomUUID();
  const students = shuffle(draft.students);
  // The marked line belongs to the first student the AI put in the group, so they stay first in it.
  const marked = students.indexOf(draft.students.find((x) => x.issue === "group")!);
  const first = students.findIndex((x) => x.issue === "group");
  [students[first], students[marked]] = [students[marked], students[first]];
  await (await getDb()).insert(classSet).values({ ...draft, students, id, courseId: course.id, unitNumber: unit.number, madeFor: userId });
  return id;
}

/** The next class in a course. `fresh` skips the handwritten ones. */
export async function newClass(userId: string, courseId: string, fresh: boolean) {
  const course = getCourse(courseId);
  if (!course) throw new Problem("That course doesn't exist.", 404);
  const left = await unseen(userId, courseId);
  if (!fresh && left.starters.length) return left.starters[0].id;
  if (await isGuest(userId)) throw new Problem(`AI can write more ${course.name} classes for you with a free account.`, 403, NEEDS_ACCOUNT);
  if (left.written.length) return left.written[0].id;
  const id = aiEnabled() ? await tryToCreate(4, 45_000, () => createClass(userId, course, left.all)) : undefined;
  if (!id) throw new Problem("The AI couldn't write a class just now. Its free plan has a limit, so try again later or pick a class that's ready.", 503);
  return id;
}

/** Runs after an answer is sent: if that was the last class in the course, the next one is written ahead of time. */
export async function prepareClass(userId: string, setId: string) {
  if (!aiEnabled() || (await isGuest(userId))) return;
  const course = getCourse((await find(setId, userId))?.courseId ?? "");
  if (!course) return;
  const left = await unseen(userId, course.id);
  if (!left.starters.length && !left.written.length) await tryToCreate(1, 1, () => createClass(userId, course, left.all));
}

export async function submitClass(userId: string, answer: { setId: string; picked: number[]; misconception: string; feedback: string }): Promise<ClassResult> {
  const s = await find(answer.setId, userId);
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

async function getClassAttempt(userId: string, attemptId: string) {
  const [row] = await (await getDb()).select().from(classAttempt).where(and(eq(classAttempt.id, attemptId), eq(classAttempt.userId, userId)));
  const s = row && (await find(row.setId, userId));
  if (!s) throw new Problem("We couldn't find that answer.", 404);
  return { row, s };
}

/** Judges a message to the group on the same four goals as feedback to one student. */
function gradeMessage(s: ClassSet, feedback: string, userId: string) {
  const group = s.students.filter((x) => x.issue === "group");
  return grade(
    {
      course: getCourse(s.courseId)!.name,
      prompt: s.prompt,
      lines: group[0].lines,
      wrongLine: s.wrongLine,
      misconception: s.misconception,
      explanation: s.explanation,
      studentName: listNames(group.map((x) => x.name)),
      personality: "careful",
      feedback,
      correction: s.correction,
    },
    userId,
  );
}

export async function coachClass(userId: string, attemptId: string) {
  const { row, s } = await getClassAttempt(userId, attemptId);
  if (row.coaching) return row.coaching;
  const coaching = await gradeMessage(s, row.feedback, userId);
  await (await getDb()).update(classAttempt).set({ coaching, feedbackScore: goalsMet(coaching) }).where(eq(classAttempt.id, attemptId));
  return coaching;
}

/** The teacher rewrites their message after the coaching. Only a better version replaces the old one. */
export async function retryClass(userId: string, attemptId: string, feedback: string): Promise<Retry> {
  const { row, s } = await getClassAttempt(userId, attemptId);
  if (!row.coaching) throw new Problem("The message hasn't been reviewed yet.", 409);
  if (row.retries >= MAX_RETRIES) throw new Problem("That's all the tries for this class.", 409);
  const before = goalsMet(row.coaching);
  const coaching = await gradeMessage(s, feedback, userId);
  const score = goalsMet(coaching);
  const improved = score > before;
  const saved = await (await getDb())
    .update(classAttempt)
    .set({ retries: row.retries + 1, ...(improved && { feedback, coaching, feedbackScore: score }) })
    .where(and(eq(classAttempt.id, attemptId), eq(classAttempt.retries, row.retries)))
    .returning({ id: classAttempt.id });
  if (!saved.length) throw new Problem("Two messages were sent at once. Please send that again.", 409);
  return { coaching, before, score, improved };
}

/** Newest first, with the details the score report needs. */
export async function classResults(userId: string) {
  const rows = await (await getDb()).select().from(classAttempt).where(eq(classAttempt.userId, userId)).orderBy(desc(classAttempt.createdAt));
  const ids = rows.map((r) => r.setId);
  const written = ids.length ? (await (await getDb()).select().from(classSet).where(inArray(classSet.id, ids))).map(asSet) : [];
  const all = new Map([...starters, ...written].map((s) => [s.id, s]));
  return rows.flatMap((row) => {
    const s = all.get(row.setId);
    return s ? [{ ...row, prompt: s.prompt, context: contextOf(s) }] : [];
  });
}
