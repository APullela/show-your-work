import "server-only";
import { asc, count, eq, isNotNull } from "drizzle-orm";
import { getDb } from "./db";
import { byUnit, summary } from "./report";
import { attempt, classAttempt, question, questionFlag, user } from "./schema";
import { average, classScoreOf } from "./score";
import { mistakes } from "./weak-spots";

/**
 * Every registered account and its progress, for the admin page only. Call it after requireAdmin().
 * It never reads passwords, answers, feedback or chats.
 */
export async function allAccounts() {
  const db = await getDb();
  const [people, attempts, classes, flags, [guests]] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, confirmed: user.emailVerified, joined: user.createdAt }).from(user).where(eq(user.isAnonymous, false)),
    db
      .select({
        userId: attempt.userId,
        practiceId: attempt.practiceId,
        at: attempt.submittedAt,
        attempt: { lineCorrect: attempt.lineCorrect, misconceptionCorrect: attempt.misconceptionCorrect, feedbackScore: attempt.feedbackScore },
        question: { id: question.id, courseId: question.courseId, unitNumber: question.unitNumber, misconception: question.misconception },
      })
      .from(attempt)
      .innerJoin(question, eq(attempt.questionId, question.id))
      .innerJoin(user, eq(attempt.userId, user.id))
      .where(isNotNull(attempt.submittedAt))
      .orderBy(asc(attempt.submittedAt)),
    db
      .select({ userId: classAttempt.userId, at: classAttempt.createdAt, sorted: classAttempt.sorted, misconceptionCorrect: classAttempt.misconceptionCorrect, feedbackScore: classAttempt.feedbackScore })
      .from(classAttempt),
    db.select({ userId: questionFlag.userId, questionId: questionFlag.questionId }).from(questionFlag),
    db.select({ n: count() }).from(user).where(eq(user.isAnonymous, true)),
  ]);
  const answersBy = Map.groupBy(attempts, (a) => a.userId);
  const classesBy = Map.groupBy(classes, (c) => c.userId);
  const flagsBy = Map.groupBy(flags, (f) => f.userId);

  const accounts = people.map((p) => {
    const answers = answersBy.get(p.id) ?? [];
    const sets = classesBy.get(p.id) ?? [];
    const missed = mistakes(answers, new Set(flagsBy.get(p.id)?.map((f) => f.questionId)));
    const times = [...answers.map((a) => a.at!), ...sets.map((c) => c.at)].map((d) => d.getTime());
    return {
      ...p,
      lastActive: times.length ? new Date(Math.max(...times)) : null,
      students: answers.length,
      sessions: new Set(answers.map((a) => a.practiceId)).size,
      total: answers.length ? summary(answers) : null,
      weakest: byUnit(answers).slice(0, 3),
      toFix: missed.filter((m) => !m.fixed).length,
      fixed: missed.filter((m) => m.fixed).length,
      classes: sets.length,
      classScore: sets.length ? average(sets.map(classScoreOf)) : null,
    };
  });
  // Most recently active first, then the newest accounts.
  accounts.sort((a, b) => (b.lastActive?.getTime() ?? 0) - (a.lastActive?.getTime() ?? 0) || b.joined.getTime() - a.joined.getTime());
  return { accounts, guests: guests.n };
}
export type AccountRow = Awaited<ReturnType<typeof allAccounts>>["accounts"][number];
