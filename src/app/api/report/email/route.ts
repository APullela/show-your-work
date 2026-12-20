import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { emailEnabled, sendEmail } from "@/lib/email";
import { getPractice, getResults, Problem } from "@/lib/practice";
import { overallEmail, sessionEmail } from "@/lib/report-email";
import { handle, readBody } from "@/lib/route";
import { aiCall } from "@/lib/schema";

const PER_TEACHER = 5;
/** Gmail allows about 500 a day. This leaves plenty for confirmation and password codes. */
const PER_DAY = 150;

/** Sends a report to the teacher's own confirmed address. There's no way to send it to someone else, so it can't be used for spam. */
export const POST = (request: Request) =>
  handle(async (teacher) => {
    const { practiceId } = await readBody(request, z.object({ practiceId: z.string().max(100).optional() }));
    if (teacher.isGuest) throw new Problem("Score reports come with a free account.", 403);
    if (!emailEnabled()) throw new Problem("Email isn't set up here yet.", 503);
    if (!teacher.confirmed) throw new Problem("Confirm your email on your account page first.", 403);

    const run = practiceId ? await getPractice(teacher.id, practiceId) : undefined;
    if (practiceId && !run) throw new Problem("We couldn't find that session.", 404);
    const results = await getResults(teacher.id, practiceId);
    if (!results.length) throw new Problem("Help a student first, and there will be something to send.", 409);

    const db = await getDb();
    const today = and(eq(aiCall.kind, "email"), gte(aiCall.createdAt, new Date(Date.now() - 86_400_000)));
    const [[mine], [all]] = await Promise.all([db.select({ n: count() }).from(aiCall).where(and(today, eq(aiCall.userId, teacher.id))), db.select({ n: count() }).from(aiCall).where(today)]);
    if (mine.n >= PER_TEACHER) throw new Problem(`You can email ${PER_TEACHER} reports a day. You can still print this one or save it as a PDF.`, 429);
    if (all.n >= PER_DAY) throw new Problem("We've sent all the emails we can today. You can still print this or save it as a PDF.", 429);
    await db.insert(aiCall).values({ userId: teacher.id, kind: "email" });

    try {
      await sendEmail(teacher.email, run ? sessionEmail(teacher.name, results, run.createdAt, run.id) : overallEmail(teacher.name, results));
    } catch (error) {
      console.error("Report email failed:", error instanceof Error ? error.message : error);
      throw new Problem("The email didn't go through. Try again in a minute.", 503);
    }
    return { to: teacher.email };
  });
