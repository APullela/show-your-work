import "server-only";
import weekLaterJson from "../../data/week-later.json";
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, ne, sql } from "drizzle-orm";
import { level, missRate, pick, type Past } from "./adaptive";
import { aiEnabled, AiUnavailable } from "./ai/client";
import { laterWork, chat, generate, gradeWithReply, keyLooksRight, reply, sameMeaning, verify, type Case } from "./ai/prompts";
import { recheck, RECHECK_MS } from "./recheck";
import { getCourse, getMisconceptions, getUnit, isAP, unitName, type Course } from "./courses";
import { getDb } from "./db";
import { attempt, practice, question, questionFlag, user } from "./schema";
import { MAX_CHAT, MAX_RETRIES, PERSONALITIES, type AnswerResult, type ChatMessage, type Coaching, type Focus, type Later, type Personality, type PracticeMode, type PublicQuestion, type QuestionNote, type Retry } from "./types";
import { mayUse, NEEDS_ACCOUNT } from "./access";
import { crowd, DAY, DAY_ZONE, dayAround, dayOf, studentOfTheDay } from "./today";
import { outcomeOf } from "./later";
import { mistakes, shuffle } from "./weak-spots";
import seeds from "../../data/seed-questions.json";
import { paperFor } from "./looks";

export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code?: string,
  ) {
    super(message);
  }
}

export const QUESTIONS_PER_SESSION = 5;
export const FRESH_PER_SESSION = 3;
type QuestionRow = typeof question.$inferSelect;

/** Looked up here, not passed in, so no page or route can forget the guest limit. */
export async function isGuest(userId: string) {
  const [row] = await (await getDb()).select({ guest: user.isAnonymous }).from(user).where(eq(user.id, userId));
  return !row || Boolean(row.guest);
}

export async function startPractice(userId: string, courseId: string, unitNumber: number | null, mode?: PracticeMode) {
  const course = getCourse(courseId);
  if (!course || (unitNumber !== null && !getUnit(course, unitNumber))) throw new Problem("That course or unit doesn't exist.", 404);
  const id = randomUUID();
  let total = QUESTIONS_PER_SESSION;
  let focus: Focus[] | null = null;
  if (mode === "fresh") {
    if (await isGuest(userId)) throw new Problem("New questions made for you come with a free account.", 403, NEEDS_ACCOUNT);
    total = FRESH_PER_SESSION;
  }
  if (mode === "fix") {
    const open = (await getMistakes(userId, courseId)).filter((m) => !m.fixed);
    if (!open.length) throw new Problem("There's nothing left to fix in this course.", 409);
    // Mixed up, so the order doesn't give the answers away.
    focus = shuffle(open.slice(0, total)).map(({ unitNumber, misconception, questionId }) => ({ unitNumber, misconception, questionId }));
    total = focus.length;
  }
  await (await getDb()).insert(practice).values({ id, userId, courseId, unitNumber: mode ? null : unitNumber, total, mode, focus });
  return id;
}

const todayRuns = async (userId?: string) => (userId ? (await getDb()).select().from(practice).where(and(eq(practice.userId, userId), eq(practice.mode, "today"))) : []);

/** Today's student, and whether this teacher has met them. Works for visitors too. */
export async function getToday(userId?: string) {
  const { id, courseId, studentName, prompt } = studentOfTheDay(dailySeeds);
  const run = (await todayRuns(userId)).find((r) => r.focus?.[0]?.questionId === id && dayOf(r.createdAt) === dayOf(new Date()));
  const [met] = run?.finishedAt ? await (await getDb()).select({ id: attempt.id }).from(attempt).where(eq(attempt.practiceId, run.id)) : [];
  return { questionId: id, courseId, course: getCourse(courseId)!.name, studentName, prompt, practiceId: run?.id, done: Boolean(run?.finishedAt), attemptId: met?.id };
}

/** The last seven daily students, today last. */
export async function getWeek(userId?: string) {
  const met = new Set((await todayRuns(userId)).filter((r) => r.finishedAt).map((r) => dayOf(r.createdAt)));
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * DAY);
    const q = studentOfTheDay(dailySeeds, date);
    return { day: i === 6 ? "Today" : date.toLocaleDateString("en-US", { weekday: "short", timeZone: DAY_ZONE }), name: q.studentName, met: met.has(dayOf(date)), isToday: i === 6 };
  });
}

/** How every teacher answered the same daily student. Only for someone who has answered already, and only as counts. */
export async function crowdFor(userId: string, attemptId: string) {
  const { attempt: mine, question: q } = await getAttempt(userId, attemptId);
  const run = await getPractice(userId, mine.practiceId);
  if (!mine.submittedAt || run?.mode !== "today") throw new Problem("Answer today's student first.", 409);
  const [from, to] = dayAround(run.createdAt);
  const rows = await (await getDb())
    .select({ line: attempt.lineGuess })
    .from(attempt)
    .innerJoin(practice, eq(attempt.practiceId, practice.id))
    .where(and(eq(practice.mode, "today"), eq(attempt.questionId, q.id), isNotNull(attempt.submittedAt), gte(practice.createdAt, from), lt(practice.createdAt, to)));
  return crowd(rows.map((r) => r.line), q.lines.length, q.wrongLine, mine.lineGuess);
}

/** Opens today's student. Coming back the same day opens the same session. */
export async function startToday(userId: string) {
  const today = await getToday(userId);
  if (today.practiceId) return today.practiceId;
  return openOne(userId, seeds.find((s) => s.id === today.questionId)!, "today");
}

/** A session with one chosen student. */
async function openOne(userId: string, q: { id: string; courseId: string; unitNumber: number; misconception: string | null }, mode: "today" | "mine" | "sent") {
  const id = randomUUID();
  await (await getDb()).insert(practice).values({ id, userId, courseId: q.courseId, unitNumber: null, total: 1, mode, focus: [{ unitNumber: q.unitNumber, misconception: q.misconception ?? "", questionId: q.id }] });
  return id;
}

/** A student a colleague sent by link. Only starter students, since those work without an account. */
/** Only AP students, so adding other courses never changes whose day it is. */
/** Grades 3 to 9 only, so a teacher of any subject can help today's student. */
const dailySeeds = seeds.filter((s) => !isAP(s.courseId));

export const getSent = (questionId: string) => seeds.find((s) => s.id === questionId);

/** Opens it. Coming back to the link carries on with the same session. */
export async function startSent(userId: string, questionId: string) {
  const q = getSent(questionId);
  if (!q) throw new Problem("We couldn't find that student.", 404);
  const runs = await (await getDb()).select().from(practice).where(and(eq(practice.userId, userId), eq(practice.mode, "sent")));
  return runs.find((r) => r.focus?.[0]?.questionId === questionId && !r.finishedAt)?.id ?? openOne(userId, q, "sent");
}

/** What this teacher missed, in one course or all of them. Questions they reported don't count. */
export async function getMistakes(userId: string, courseId?: string) {
  const guest = await isGuest(userId);
  const results = (await getResults(userId)).filter((r) => (!courseId || r.question.courseId === courseId) && mayUse(r.question, guest));
  const flags = await (await getDb()).select({ id: questionFlag.questionId }).from(questionFlag).where(eq(questionFlag.userId, userId));
  return mistakes(results, new Set(flags.map((f) => f.id)));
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

export async function courseHistory(userId: string, courseId: string) {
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

export function mostNeeded<T>(items: T[], need: (item: T) => number) {
  const weights = items.map((i) => 0.05 + need(i) ** 2);
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (roll -= weights[i]) <= 0) ?? items[items.length - 1];
}

/** The unit's own list, unless the planted idea isn't on it. Then the options come from the question it was missed on. */
const withPlant = (list: string[] | undefined, plant?: { misconception: string; options: string[] }) =>
  plant && !list?.includes(plant.misconception) ? plant.options : list;

/** Five options for one question, always with the planted one among them. */
export const fiveOf = (list: string[], must?: string) => [...(must ? [must] : []), ...shuffle(list.filter((o) => o !== must))].slice(0, 5);

/** Write a new question aimed at this teacher's weak spots. Saved only if the second check agrees. */
export async function createQuestion(userId: string | null, course: Course, unitNumber: number | null, past: Past[], plant?: { misconception: string; options: string[] }) {
  if (userId && (await isGuest(userId))) return undefined;
  const unit = getUnit(
    course,
    unitNumber ?? mostNeeded(course.units, (u) => missRate(past.filter((p) => p.unitNumber === u.number))).number,
  )!;
  const inUnit = past.filter((p) => p.unitNumber === unit.number);
  const options = withPlant(getMisconceptions(course.id, unit.number), plant);
  const known = options ?? [...new Set(inUnit.flatMap((p) => p.misconception ?? []))];
  const target = plant ? plant.misconception : known.length ? mostNeeded(known, (m) => missRate(inUnit.filter((p) => p.misconception === m))) : undefined;
  // Level 4 has no mistake, so it can't hold a planted one.
  const difficulty = Math.min(plant ? 3 : 4, Math.round(level(inUnit)));
  const personality = oneOf(PERSONALITIES);

  const draft = await generate({ course, unit, difficulty, personality, target, options: options && fiveOf(options, target), userId });
  if (!draft || (plant && draft.misconception !== plant.misconception) || !(await verify(draft, course, userId))) return undefined;
  const [saved] = await (await getDb())
    .insert(question)
    .values({ ...draft, id: randomUUID(), courseId: course.id, unitNumber: unit.number, difficulty, personality, source: "ai", checked: "ok", madeFor: userId })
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
    paper: paperFor(q.courseId),
    canRead: !q.courseId.includes("computer-science") && course.category !== "World Languages and Cultures",
    note: row.note,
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
  const save = async (questionId: string, note: QuestionNote | null = null) => {
    await db.insert(attempt).values({ id: randomUUID(), practiceId: run.id, userId, questionId, position, note }).onConflictDoNothing();
    // Read it back: if two requests raced, both get the same question.
    const [row] = await db
      .select({ attempt, question })
      .from(attempt)
      .innerJoin(question, eq(attempt.questionId, question.id))
      .where(and(eq(attempt.practiceId, run.id), eq(attempt.position, position)));
    return toPublic(row.attempt, row.question, run.total);
  };
  if (run.mode) {
    const special = await chooseForMode(userId, run, course, position, past, order);
    if (special) return save(special.question.id, special.note);
  }
  const guest = await isGuest(userId);
  const all = await inCourse(userId, run.courseId);
  const bank = all.filter((q) => q.source !== "mine" && (run.unitNumber === null || q.unitNumber === run.unitNumber));
  const seen = new Set(order);
  // Starter questions come before AI-written ones.
  const unseen = bank.filter((q) => !seen.has(q.id));
  const starters = unseen.filter((q) => q.source === "seed");
  let chosen = await pickChecked(starters.length ? starters : unseen, past, course, userId);

  if (!chosen && aiEnabled() && !guest) {
    // The second check is strict, so allow a few tries within a time limit.
    chosen = await tryToCreate(5, 45_000, () => createQuestion(userId, course, run.unitNumber, past));
  }
  if (!chosen) {
    // AI can't help right now: use an unseen question from another unit, then the one seen longest ago.
    const lastSeen = (id: string) => order.lastIndexOf(id);
    chosen = [...all].sort((a, b) => lastSeen(a.id) - lastSeen(b.id))[0];
    // The session stays open, so it carries on with new questions if the guest signs up.
    if (guest && !run.mode && (!chosen || seen.has(chosen.id))) {
      throw new Problem(`You've met every starter student in ${course.name}. A free account gets you new ones.`, 403, NEEDS_ACCOUNT);
    }
    // Every question left was already in this session, so finish early instead of repeating a student.
    if (chosen && position > 1 && order.slice(1 - position).includes(chosen.id)) {
      await db.update(practice).set({ finishedAt: new Date() }).where(eq(practice.id, run.id));
      return null;
    }
  }
  if (!chosen) {
    throw new Problem("We couldn't find a question for this course just now. Try again in a moment.", 503);
  }

  return save(chosen.id, run.mode ? (order.includes(chosen.id) ? "again" : "bank") : null);
}

type Chosen = { question: QuestionRow; note: QuestionNote } | undefined;
type Run = typeof practice.$inferSelect;

/** The questions in a course that this teacher may get. */
const inCourse = async (userId: string, courseId: string) => {
  const hidden = await hiddenQuestions(userId, courseId);
  const guest = await isGuest(userId);
  const rows = await (await getDb()).select().from(question).where(eq(question.courseId, courseId));
  // A question from a teacher's own lesson stays with that teacher.
  return rows.filter((q) => (q.source !== "mine" || q.madeFor === userId) && !hidden.has(q.id) && q.checked !== "bad" && mayUse(q, guest));
};

/** Writes a student who answers the teacher's own question, then opens a one-student session with them. */
export async function startLesson(userId: string, courseId: string, unitNumber: number, text: string) {
  const course = getCourse(courseId);
  const unit = course && getUnit(course, unitNumber);
  if (!unit) throw new Problem("That course or unit doesn't exist.", 404);
  if (await isGuest(userId)) throw new Problem("Using your own questions comes with a free account.", 403, NEEDS_ACCOUNT);
  if (!aiEnabled()) throw new Problem("This needs AI, which isn't set up here yet.", 503);
  const before = (await getLessons(userId)).filter((q) => normal(q.prompt) === normal(text));
  let busy = true;
  const made = await tryToCreate(3, 45_000, async () => {
    const personality = oneOf(PERSONALITIES);
    const difficulty = 1 + (before.length % 3);
    const draft = await generate({ course, unit, difficulty, personality, userId, own: { question: text, avoid: before.flatMap((q) => q.misconception ?? []) } });
    busy = false;
    if (!draft || !(await verify(draft, course, userId))) return undefined;
    const [saved] = await (await getDb())
      .insert(question)
      .values({ ...draft, id: randomUUID(), courseId, unitNumber, difficulty, personality, source: "mine", checked: "ok", madeFor: userId })
      .returning();
    return saved;
  });
  if (!made) throw new Problem(busy ? "The AI is busy right now. Your question is still here, so try again in a minute." : "We couldn't make a student for that one. Questions with one clear answer work best.", busy ? 503 : 422);
  return meetAgain(userId, made.id);
}

/** Opens a session with a student from the teacher's own lesson. */
async function meetAgain(userId: string, questionId: string) {
  const db = await getDb();
  const [q] = await db.select().from(question).where(and(eq(question.id, questionId), eq(question.madeFor, userId)));
  return openOne(userId, q, "mine");
}

/** Every student written for this teacher's own questions, newest first. */
export const getLessons = async (userId: string) =>
  (await getDb()).select().from(question).where(and(eq(question.madeFor, userId), eq(question.source, "mine"))).orderBy(desc(question.createdAt));

/** A few tries at a new question, within a time limit. Undefined if the AI is busy. */
export async function tryToCreate<T>(tries: number, ms: number, create: () => Promise<T | undefined>) {
  const deadline = Date.now() + ms;
  try {
    for (let i = 0; i < tries && Date.now() < deadline; i++) {
      const made = await create();
      if (made) return made;
    }
  } catch (error) {
    if (!(error instanceof AiUnavailable)) throw error;
  }
}

/** Plants one missed idea in a new problem. */
const plantAgain = (userId: string, course: Course, f: Focus, past: Past[], all: QuestionRow[]) => {
  const original = all.find((q) => q.id === f.questionId) ?? all.find((q) => q.unitNumber === f.unitNumber && q.misconception === f.misconception);
  return createQuestion(userId, course, f.unitNumber, past, { misconception: f.misconception, options: original?.options ?? [f.misconception] });
};

/** Weakest units come first, but only ones this teacher has tried. */
const weakUnit = (past: Past[]) => {
  const units = [...new Set(past.map((p) => p.unitNumber))];
  return units.length ? mostNeeded(units, (u) => missRate(past.filter((p) => p.unitNumber === u))) : null;
};

/** The next question of a weak-spots session. */
async function chooseForMode(userId: string, run: Run, course: Course, position: number, past: Past[], order: string[]): Promise<Chosen> {
  const all = await inCourse(userId, run.courseId);
  const unseen = all.filter((q) => !order.includes(q.id));
  const noteOf = (q: QuestionRow): QuestionNote => (q.madeFor === userId ? "new" : "bank");
  if (run.mode === "fix") {
    const f = run.focus?.[position - 1];
    if (!f) return undefined;
    const same = (q: QuestionRow) => q.unitNumber === f.unitNumber && q.misconception === f.misconception;
    const ready = await pickChecked(unseen.filter(same), past, course, userId);
    if (ready) return { question: ready, note: noteOf(ready) };
    const made = aiEnabled() && !(await isGuest(userId)) ? await tryToCreate(2, 30_000, () => plantAgain(userId, course, f, past, all)) : undefined;
    if (made) return { question: made, note: "new" };
    const again = all.find((q) => q.id === f.questionId) ?? all.find(same);
    return again && { question: again, note: "again" };
  }
  if (run.mode === "today" || run.mode === "mine" || run.mode === "sent") {
    const q = all.find((x) => x.id === run.focus?.[0]?.questionId);
    return q && { question: q, note: run.mode };
  }
  const mine = unseen.filter((q) => q.madeFor === userId);
  if (mine.length) return { question: pick(mine, past) as QuestionRow, note: "new" };
  const made = aiEnabled() ? await tryToCreate(3, 40_000, () => createQuestion(userId, course, weakUnit(past), past)) : undefined;
  if (made) return { question: made, note: "new" };
  const ready = await pickChecked(unseen, past, course, userId);
  return ready && { question: ready, note: "bank" };
}

/** Writes the next question of a weak-spots session while the teacher works on this one. */
async function prepareForMode(userId: string, run: Run, course: Course) {
  const [{ n }] = await (await getDb()).select({ n: count() }).from(attempt).where(eq(attempt.practiceId, run.id));
  if (n >= run.total) return;
  const { past, order } = await courseHistory(userId, run.courseId);
  const all = await inCourse(userId, run.courseId);
  const unseen = all.filter((q) => !order.includes(q.id));
  const f = run.focus?.[n];
  if (run.mode === "fix") {
    if (!f || unseen.some((q) => q.unitNumber === f.unitNumber && q.misconception === f.misconception)) return;
    await tryToCreate(1, 1, () => plantAgain(userId, course, f, past, all));
  } else if (!unseen.some((q) => q.madeFor === userId)) {
    await tryToCreate(1, 1, () => createQuestion(userId, course, weakUnit(past), past));
  }
}

/** Runs after a response is sent, so fresh questions are ready before they're needed. */
export async function topUpBank(userId: string, practiceId: string) {
  if (!aiEnabled() || (await isGuest(userId))) return;
  const run = await getPractice(userId, practiceId);
  if (!run || run.finishedAt) return;
  if (run.mode) return prepareForMode(userId, run, getCourse(run.courseId)!);
  const { past, order } = await courseHistory(userId, run.courseId);
  const bank = await (await getDb()).select({ id: question.id }).from(question).where(and(scopeOf(run.courseId, run.unitNumber), ne(question.source, "mine")));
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
  const { coaching, studentReply } = await gradeWithReply(toCase(row, q), userId);
  await (await getDb()).update(attempt).set({ coaching, studentReply, feedbackScore: goalsMet(coaching) }).where(eq(attempt.id, attemptId));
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
  const { coaching, studentReply } = await gradeWithReply({ ...toCase(row, q), feedback }, userId);
  const score = goalsMet(coaching);
  const improved = score > before;
  const saved = await (await getDb())
    .update(attempt)
    .set({
      retries: row.retries + 1,
      ...(improved && { feedback, coaching, feedbackScore: score, studentReply, firstTry: row.firstTry ?? { feedback: row.feedback ?? "", score: before } }),
    })
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId), eq(attempt.retries, row.retries), sql`jsonb_array_length(${attempt.chat}) = 0`))
    .returning({ id: attempt.id });
  if (!saved.length) throw new Problem("Two messages were sent at once. Please send that again.", 409);
  return { coaching, before, score, improved };
}

/** New questions for the ready-made students, written ahead of time. */
const weekLaterSet = weekLaterJson as Record<string, { prompt: string; lines: string[]; right: string; wrong: string }>;

/** The same student a week later, on a new question about the same idea. The AI only writes it for students it made up. Never scored. */
export async function weekLater(userId: string, attemptId: string): Promise<Later> {
  const { attempt: row, question: q } = await getAttempt(userId, attemptId);
  if (!row.coaching || !row.studentReply) throw new Problem("The student hasn't replied yet.", 409);
  if (q.wrongLine === null) throw new Problem("This student had it right all along.", 409);
  // A better second try, or a good talk, can change the result. Then there's a new question.
  const outcome = outcomeOf(row.coaching, row.chat);
  if (row.later?.outcome === outcome) return row.later;
  const stuck = outcome === "stuck";
  const ready = weekLaterSet[q.id];
  const work = ready
    ? { prompt: ready.prompt, lines: [...ready.lines, stuck ? ready.right : ready.wrong], wrongLine: stuck ? null : ready.lines.length, correction: stuck ? null : ready.right }
    : await laterWork(toCase(row, q), stuck, userId);
  if (!work) throw new Problem("That didn't work this time. Please try again.", 503);
  const later: Later = { outcome, ...work };
  await (await getDb()).update(attempt).set({ later }).where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId)));
  return later;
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
