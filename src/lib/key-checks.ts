import "server-only";
import { count, eq } from "drizzle-orm";
import { getDb } from "./db";
import { keyCheck } from "./schema";

/** Remembers what the second check decided. It must never get in the way of the question itself. */
export async function noteCheck(passed: boolean) {
  try {
    await (await getDb()).insert(keyCheck).values({ passed });
  } catch (error) {
    console.error("Couldn't save a check result", error);
  }
}

/** How many questions and classes the second check has looked at, and how many it threw out. Null until there are enough to mean something. */
export async function checkTotals() {
  try {
    const db = await getDb();
    const [[all], [out]] = await Promise.all([db.select({ n: count() }).from(keyCheck), db.select({ n: count() }).from(keyCheck).where(eq(keyCheck.passed, false))]);
    return all.n >= 10 ? { looked: all.n, out: out.n } : null;
  } catch {
    return null;
  }
}
