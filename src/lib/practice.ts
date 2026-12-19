import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { level, missRate, pick, type Past } from "./adaptive";
import { aiEnabled, AiUnavailable } from "./ai/client";
import { chat, generate, grade, keyLooksRight, reply, sameMeaning, verify, type Case } from "./ai/prompts";
import { recheck, RECHECK_MS } from "./recheck";
import { getCourse, getMisconceptions, getUnit, unitName, type Course } from "./courses";
import { getDb } from "./db";
import { attempt, practice, question, questionFlag, user } from "./schema";
import { MAX_CHAT, MAX_RETRIES, PERSONALITIES, type AnswerResult, type ChatMessage, type Coaching, type Personality, type PublicQuestion, type Retry } from "./types";

export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export const QUESTIONS_PER_SESSION = 5;
type QuestionRow = typeof question.$inferSelect;

export async function startPractice(userId: string, courseId: string, unitNumber: number | null) {
  const course = getCourse(courseId);
  if (!course || (unitNumber !== null && !getUnit(course, unitNumber))) throw new Problem("That course or unit doesn't exist.", 404);
  const id = randomUUID();
  await (await getDb()).insert(practice).values({ id, userId, courseId, unitNumber, total: QUESTIONS_PER_SESSION });
  return id;
}

/** Every lookup is filtered by the signed-in teacher, so nobody can open someone else's work. */
export async function getPractice(userId: string, id: string) {
  const [row] = await (await getDb())
    .select()
    .from(practice)
    .where(and(eq(practice.id, id), eq(practice.userId, userId)));
  return row;
}

async function getAttempt(userId: string, id: string) {
  const [row] = await (await getDb())
    .select({ attempt, question })
    .from(attempt)
    .innerJoin(question, eq(attempt.questionId, question.id))
    .where(and(eq(attempt.id, id), eq(attempt.userId, userId)));
  if (!row) throw new Problem("We couldn't find that question.", 404);
  return row;
}

async function courseHistory(userId: string, courseId: string) {
  const rows = await (await getDb())
    .select({
      questionId: question.id,
      unitNumber: question.unitNumber,
      misconception: question.misconception,
      lineCorrect: attempt.lineCorrect,
      misconceptionCorrect: attempt.misconceptionCorrect,
      submittedAt: attempt.submittedAt,
    })
    .from(attempt)
    .innerJoin(question, eq(attempt.questionId, question.id))
    .where(and(eq(attempt.userId, userId), eq(question.courseId, courseId)))
    .orderBy(asc(attempt.createdAt));
  const past: Past[] = rows
    .filter((r) => r.submittedAt)
    .map((r) => ({
      unitNumber: r.unitNumber,
      misconception: r.misconception,
      lineCorrect: Boolean(r.lineCorrect),
      misconceptionCorrect: Boolean(r.misconceptionCorrect),
    }));
  return { past, order: rows.map((r) => r.questionId) };
}

/** Two small, fast models. The second is asked only if the first is busy or disagrees with the answer key. */
const RECHECK_MODELS = ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"];

/** Picks a question and rechecks its answer key first, if that hasn't been done. Gives up after RECHECK_MS. */
async function pickChecked(candidates: QuestionRow[], past: Past[], course: Course, userId: string) {
  const deadline = Date.now() + RECHECK_MS;
  let left = candidates;
  let doubtful: QuestionRow | undefined;
  while (left.length) {
    const chosen = pick(left, past) as QuestionRow;
    if (chosen.checked === "ok" || !aiEnabled()) return chosen;
    const verdict = await recheck(
      (opinion, timeoutMs) => keyLooksRight(chosen, course, userId, { models: [RECHECK_MODELS[opinion]], timeoutMs }),
      deadline,
    );
    if (verdict === "ok" || verdict === "bad") {
      await (await getDb()).update(question).set({ checked: verdict }).where(eq(question.id, chosen.id));
    }
    if (verdict === "ok" || verdict === "no answer") return chosen;
    if (verdict === "unsure") doubtful ??= chosen;
    left = left.filter((q) => q.id !== chosen.id);
  }
  return doubtful;
}

const scopeOf = (courseId: string, unitNumber: number | null) =>
  unitNumber === null
    ? eq(question.courseId, courseId)
    : and(eq(question.courseId, courseId), eq(question.unitNumber, unitNumber));

const FLAGS_TO_HIDE = 3;

/** Questions this teacher reported, plus any reported by several teachers with accounts (guests are too easy to fake). */
async function hiddenQuestions(userId: string, courseId: string) {
  const flags = await (await getDb())
    .select({ id: questionFlag.questionId, by: questionFlag.userId, guest: user.isAnonymous })
    .from(questionFlag)
    .innerJoin(question, eq(questionFlag.questionId, question.id))
    .innerJoin(user, eq(questionFlag.userId, user.id))
    .where(eq(question.courseId, courseId));
  return new Set(flags.filter((f) => f.by === userId || flags.filter((g) => g.id === f.id && !g.guest).length >= FLAGS_TO_HIDE).map((f) => f.id));
}

const oneOf = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

function mostNeeded<T>(items: T[], need: (item: T) => number) {
  const weights = items.map((i) => 0.05 + need(i) ** 2);
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (roll -= weights[i]) <= 0) ?? items[items.length - 1];
}

/** Write a new question aimed at this teacher's weak spots. Saved only if the second check agrees. */
export async function createQuestion(userId: string | null, course: Course, unitNumber: number | null, past: Past[]) {
  const unit = getUnit(
    course,
    unitNumber ?? mostNeeded(course.units, (u) => missRate(past.filter((p) => p.unitNumber === u.number))).number,
  )!;
  const inUnit = past.filter((p) => p.unitNumber === unit.number);
  const options = getMisconceptions(course.id, unit.number);
  const known = options ?? [...new Set(inUnit.flatMap((p) => p.misconception ?? []))];
  const target = known.length ? mostNeeded(known, (m) => missRate(inUnit.filter((p) => p.misconception === m))) : undefined;
  const difficulty = Math.round(level(inUnit));
  const personality = oneOf(PERSONALITIES);

  const draft = await generate({ course, unit, difficulty, personality, target, options, userId });
  if (!draft || !(await verify(draft, course, userId))) return undefined;
  const [saved] = await (await getDb())
    .insert(question)
    .values({ ...draft, id: randomUUID(), courseId: course.id, unitNumber: unit.number, difficulty, personality, source: "ai", checked: "ok" })
    .returning();
  return saved;
}

function toPublic(row: typeof attempt.$inferSelect, q: QuestionRow, total: number): PublicQuestion {
  const course = getCourse(q.courseId)!;
  return {
    attemptId: row.id,
    position: row.position,
    total,
    context: `${course.name} · ${unitName(course, q.unitNumber)}`,
    studentName: q.studentName,
    personality: q.personality as Personality,
    prompt: q.prompt,
    lines: q.lines,
    options: [...q.options].sort(),
    isCode: q.courseId.includes("computer-science"),
  };
}

export async function nextQuestion(userId: string, practiceId: string): Promise<PublicQuestion | null> {
  const db = await getDb();
  const run = await getPractice(userId, practiceId);
  if (!run) throw new Problem("We couldn't find that session.", 404);

  const [last] = await db
    .select({ attempt, question })
    .from(attempt)
    .innerJoin(question, eq(attempt.questionId, question.id))
    .where(eq(attempt.practiceId, run.id))
    .orderBy(desc(attempt.position))
    .limit(1);
  if (last && !last.attempt.submittedAt) return toPublic(last.attempt, last.question, run.total);
  const position = (last?.attempt.position ?? 0) + 1;
  if (run.finishedAt || position > run.total) return null;

  const course = getCourse(run.courseId)!;
  const { past, order } = await courseHistory(userId, run.courseId);
  const hidden = await hiddenQuestions(userId, run.courseId);
  const bank = (await db.select().from(question).where(scopeOf(run.courseId, run.unitNumber))).filter((q) => !hidden.has(q.id) && q.checked !== "bad");
  const seen = new Set(order);
  // Starter questions come before AI-written ones.
  const unseen = bank.filter((q) => !seen.has(q.id));
  const starters = unseen.filter((q) => q.source === "seed");
  let chosen = await pickChecked(starters.length ? starters : unseen, past, course, userId);

  if (!chosen && aiEnabled()) {
    try {
      // The second check is strict, so allow a few tries within a time limit.
      const deadline = Date.now() + 45_000;
      for (let tries = 0; tries < 5 && !chosen && Date.now() < deadline; tries++) {
        chosen = await createQuestion(userId, course, run.unitNumber, past);
      }
    } catch (error) {
      if (!(error instanceof AiUnavailable)) throw error;
    }
  }
  if (!chosen) {
    // AI can't help right now: use an unseen question from another unit, then the one seen longest ago.
    const lastSeen = (id: string) => order.lastIndexOf(id);
    const wholeCourse = await db.select().from(question).where(eq(question.courseId, run.courseId));
    chosen = wholeCourse.filter((q) => !hidden.has(q.id) && q.checked !== "bad").sort((a, b) => lastSeen(a.id) - lastSeen(b.id))[0];
    // Every question left was already in this session, so finish early instead of repeating a student.
    if (chosen && position > 1 && order.slice(1 - position).includes(chosen.id)) {
      await db.update(practice).set({ finishedAt: new Date() }).where(eq(practice.id, run.id));
      return null;
    }
  }
  if (!chosen) {
    throw new Problem("We couldn't find a question for this course just now. Try again in a moment.", 503);
  }

  await db
    .insert(attempt)
    .values({ id: randomUUID(), practiceId: run.id, userId, questionId: chosen.id, position })
    .onConflictDoNothing();
  // Read it back: if two requests raced, both get the same question.
  const [row] = await db
    .select({ attempt, question })
    .from(attempt)
    .innerJoin(question, eq(attempt.questionId, question.id))
    .where(and(eq(attempt.practiceId, run.id), eq(attempt.position, position)));
  return toPublic(row.attempt, row.question, run.total);
}

/** Runs after a response is sent, so fresh questions are ready before they're needed. */
export async function topUpBank(userId: string, practiceId: string) {
  if (!aiEnabled()) return;
  const run = await getPractice(userId, practiceId);
  if (!run || run.finishedAt) return;
  const { past, order } = await courseHistory(userId, run.courseId);
  const bank = await (await getDb()).select({ id: question.id }).from(question).where(scopeOf(run.courseId, run.unitNumber));
  if (bank.filter((q) => !order.includes(q.id)).length >= 3) return;
  try {
    await createQuestion(userId, getCourse(run.courseId)!, run.unitNumber, past);
  } catch (error) {
    if (!(error instanceof AiUnavailable)) throw error;
  }
}

const normal = (text: string) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function submitAnswer(
  userId: string,
  attemptId: string,
  answer: { line: number | null; misconception: string | null; feedback: string },
): Promise<AnswerResult> {
  const db = await getDb();
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (row.submittedAt) throw new Problem("You already answered this one.", 409);
  if (answer.line !== null && answer.line >= q.lines.length) throw new Problem("That line doesn't exist.");
  if (answer.line !== null && !answer.misconception) throw new Problem("Name the misconception first.");

  const lineCorrect = answer.line === q.wrongLine;
  let misconceptionCorrect = false;
  if (q.misconception === null) misconceptionCorrect = lineCorrect;
  else if (answer.line !== null && answer.misconception) {
    misconceptionCorrect = normal(answer.misconception) === normal(q.misconception);
    if (!misconceptionCorrect && !q.options.includes(answer.misconception)) {
      try {
        misconceptionCorrect = await sameMeaning(answer.misconception, q.misconception, userId);
      } catch (error) {
        if (!(error instanceof AiUnavailable)) throw error;
        throw new Problem("We can't check your own wording right now. Please pick from the list.", 503);
      }
    }
  }

  const updated = await db
    .update(attempt)
    .set({
      lineGuess: answer.line,
      misconceptionGuess: answer.line === null ? null : answer.misconception,
      feedback: answer.feedback,
      lineCorrect,
      misconceptionCorrect,
      submittedAt: new Date(),
    })
    .where(and(eq(attempt.id, attemptId), isNull(attempt.submittedAt)))
    .returning({ position: attempt.position });
  if (!updated.length) throw new Problem("You already answered this one.", 409);

  const run = await getPractice(userId, row.practiceId);
  if (run && updated[0].position >= run.total) {
    await db.update(practice).set({ finishedAt: new Date() }).where(eq(practice.id, run.id));
  }
  return {
    lineCorrect,
    misconceptionCorrect,
    wrongLine: q.wrongLine,
    misconception: q.misconception,
    explanation: q.explanation,
    correction: q.correction,
    aiEnabled: aiEnabled(),
  };
}

const toCase = (row: typeof attempt.$inferSelect, q: QuestionRow): Case => ({
  course: getCourse(q.courseId)!.name,
  prompt: q.prompt,
  lines: q.lines,
  wrongLine: q.wrongLine,
  misconception: q.misconception,
  explanation: q.explanation,
  studentName: q.studentName,
  personality: q.personality as Personality,
  feedback: row.feedback ?? "",
  correction: q.correction,
});

export const goalsMet = (coaching: Coaching) => Object.values(coaching.rubric).filter((r) => r.met).length;

export async function coachAttempt(userId: string, attemptId: string) {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.submittedAt) throw new Problem("Submit your answer first.", 409);
  if (row.coaching) return row.coaching;
  const coaching = await grade(toCase(row, q), userId);
  await (await getDb()).update(attempt).set({ coaching, feedbackScore: goalsMet(coaching) }).where(eq(attempt.id, attemptId));
  return coaching;
}

export async function replyToAttempt(userId: string, attemptId: string) {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.coaching) throw new Problem("The feedback hasn't been reviewed yet.", 409);
  if (row.studentReply) return row.studentReply;
  const studentReply = await reply(toCase(row, q), row.coaching, userId);
  await (await getDb()).update(attempt).set({ studentReply }).where(eq(attempt.id, attemptId));
  return studentReply;
}

/** The teacher rewrites their feedback after the coaching. A better version replaces the old one, and the student answers it. */
export async function retryFeedback(userId: string, attemptId: string, feedback: string): Promise<Retry> {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.coaching) throw new Problem("The feedback hasn't been reviewed yet.", 409);
  if (row.chat.length) throw new Problem("You're already talking to this student. Keep going in the chat.", 409);
  if (row.retries >= MAX_RETRIES) throw new Problem("That's all the tries for this student.", 409);
  const before = goalsMet(row.coaching);
  const coaching = await grade({ ...toCase(row, q), feedback }, userId);
  const score = goalsMet(coaching);
  const improved = score > before;
  const saved = await (await getDb())
    .update(attempt)
    .set({
      retries: row.retries + 1,
      ...(improved && { feedback, coaching, feedbackScore: score, studentReply: null, firstTry: row.firstTry ?? { feedback: row.feedback ?? "", score: before } }),
    })
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId), eq(attempt.retries, row.retries), sql`jsonb_array_length(${attempt.chat}) = 0`))
    .returning({ id: attempt.id });
  if (!saved.length) throw new Problem("Two messages were sent at once. Please send that again.", 409);
  return { coaching, before, score, improved };
}

/** Rules out a few lines that are fine. The same question always gives the same hint. */
export async function hintFor(userId: string, attemptId: string) {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (row.submittedAt) throw new Problem("You already answered this one.", 409);
  const seed = [...row.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const fine = q.lines.map((_, i) => i).filter((i) => i !== q.wrongLine);
  const start = seed % fine.length;
  const lines = [...fine.slice(start), ...fine.slice(0, start)].slice(0, Math.max(1, Math.floor((q.lines.length - 1) / 2)));
  await (await getDb()).update(attempt).set({ hintUsed: true }).where(eq(attempt.id, attemptId));
  return { lines: lines.sort((a, b) => a - b) };
}

/** The teacher thinks the question itself is wrong. They won't see it again. */
export async function flagQuestion(userId: string, attemptId: string) {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.submittedAt) throw new Problem("Submit your answer first.", 409);
  await (await getDb()).insert(questionFlag).values({ questionId: q.id, userId }).onConflictDoNothing();
  return { ok: true };
}

/** Keep talking to the student after the first reply. Never changes the score. */
export async function continueChat(userId: string, attemptId: string, message: string) {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.studentReply) throw new Problem("The student hasn't replied yet.", 409);
  if (row.chat.filter((m) => m.from === "teacher").length >= MAX_CHAT) throw new Problem("That's all the messages for this student.", 409);
  const answer = await chat(toCase(row, q), [{ from: "student", ...row.studentReply }, ...row.chat], message, userId);
  const next: ChatMessage[] = [...row.chat, { from: "teacher", text: message }, { from: "student", ...answer }];
  const saved = await (await getDb())
    .update(attempt)
    .set({ chat: next })
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId), sql`jsonb_array_length(${attempt.chat}) = ${row.chat.length}`))
    .returning({ id: attempt.id });
  if (!saved.length) throw new Problem("Two messages were sent at once. Please send that again.", 409);
  return answer;
}

/** Everything the reports need: each submitted answer with its question. */
export async function getResults(userId: string, practiceId?: string) {
  return (await getDb())
    .select({ attempt, question, practice })
    .from(attempt)
    .innerJoin(question, eq(attempt.questionId, question.id))
    .innerJoin(practice, eq(attempt.practiceId, practice.id))
    .where(
      and(
        eq(attempt.userId, userId),
        isNotNull(attempt.submittedAt),
        practiceId ? eq(attempt.practiceId, practiceId) : undefined,
      ),
    )
    .orderBy(asc(attempt.submittedAt));
}
export type Result = Awaited<ReturnType<typeof getResults>>[number];
