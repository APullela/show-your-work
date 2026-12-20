import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, count, eq } from "drizzle-orm";
import { getDb } from "./db";
import { Problem } from "./practice";
import { reportLink, reportShare, user } from "./schema";

const LETTERS = "BCDFGHJKMNPQRSTVWXYZ23456789"; // no 0, 1 or L, and no vowels, so it never spells a word
const MAX_ADDED = 30;
const newCode = () => Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
export const pretty = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;

/** The teacher's own code, if they're sharing, and how many accounts have used it. */
export async function sharing(userId: string) {
  const db = await getDb();
  const [row] = await db.select().from(reportShare).where(eq(reportShare.ownerId, userId));
  const [used] = await db.select({ n: count() }).from(reportLink).where(eq(reportLink.ownerId, userId));
  return { code: row ? pretty(row.code) : null, usedBy: used.n };
}

/** Only these teachers' scores may be shown to this account. */
export async function addedTeachers(viewerId: string) {
  return (await getDb())
    .select({ id: user.id, name: user.name })
    .from(reportLink)
    .innerJoin(user, eq(reportLink.ownerId, user.id))
    .where(eq(reportLink.viewerId, viewerId))
    .orderBy(asc(reportLink.createdAt));
}

export async function startSharing(userId: string) {
  await (await getDb()).insert(reportShare).values({ ownerId: userId, code: newCode() }).onConflictDoNothing();
  return sharing(userId);
}

/** Ends sharing for everyone: the code stops working and the scores leave every grand report. */
export async function stopSharing(userId: string) {
  const db = await getDb();
  await db.delete(reportShare).where(eq(reportShare.ownerId, userId));
  await db.delete(reportLink).where(eq(reportLink.ownerId, userId));
  return sharing(userId);
}

export async function addReport(viewerId: string, typed: string) {
  const db = await getDb();
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const [share] = await db.select().from(reportShare).where(eq(reportShare.code, code));
  if (!share) throw new Problem("That code doesn't match a score report. Check it and try again.", 404);
  if (share.ownerId === viewerId) throw new Problem("That's your own code. Your scores are already in here.");
  if ((await addedTeachers(viewerId)).length >= MAX_ADDED) throw new Problem(`You can add up to ${MAX_ADDED} score reports.`);
  await db.insert(reportLink).values({ viewerId, ownerId: share.ownerId }).onConflictDoNothing();
  return { ok: true };
}

export async function removeReport(viewerId: string, ownerId: string) {
  await (await getDb()).delete(reportLink).where(and(eq(reportLink.viewerId, viewerId), eq(reportLink.ownerId, ownerId)));
  return { ok: true };
}
