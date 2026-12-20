import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, count, eq, gte, lt, sql } from "drizzle-orm";
import seeds from "../../data/seed-questions.json";
import { getCourse, isAP, unitName } from "./courses";
import { getDb } from "./db";
import type { LiveState } from "./live-types";

import { isPolite } from "./polite";
import { Problem } from "./practice";
import { quickCoach } from "./quick-coach";
import { liveAnswer, livePlayer, liveRoom } from "./schema";
import type { Personality } from "./types";
import { shuffle } from "./weak-spots";

/** No vowels, so a code on the big screen can never spell a word. No 0 or 1 either, which look like letters. */
const LETTERS = "BCDFGHJKMNPQRSTVWXYZ23456789";
const PER_ROUND = 5;
const MOST_PLAYERS = 200;
const DAY = 86_400_000;
const NAMES = [...new Set(seeds.map((q) => q.studentName))];

/** Students from different subjects that people who don't teach AP can answer too. */
export const MIX = "mix";

/** Starts a room. One student at most has no mistake, and never the first one. */
export async function createLive(hostId: string, courseId: string) {
  const pool = seeds.filter((q) => (courseId === MIX ? !isAP(q.courseId) : q.courseId === courseId));
  if (!pool.length) throw new Problem("Please pick a course.");
  const db = await getDb();
  await db.delete(liveRoom).where(lt(liveRoom.createdAt, new Date(Date.now() - DAY)));
  const [{ n }] = await db.select({ n: count() }).from(liveRoom).where(eq(liveRoom.hostId, hostId));
  if (n >= 30) throw new Problem("You've started a lot of live rounds today. Please try again tomorrow.", 429);

  const mixed = shuffle(pool);
  const right = mixed.filter((q) => q.wrongLine === null).slice(0, 1);
  const wrong = mixed.filter((q) => q.wrongLine !== null).slice(0, PER_ROUND - right.length).sort((a, b) => a.difficulty - b.difficulty);
  const set = [...wrong.slice(0, 2), ...right, ...wrong.slice(2)].map((q) => q.id);
  for (let i = 0; i < 5; i++) {
    const code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
    const made = await db.insert(liveRoom).values({ code, hostId, questions: set }).onConflictDoNothing().returning();
    if (made.length) return { code };
  }
  throw new Problem("Please try again.", 503);
}

export const tidyCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);

export async function getRoom(code: string) {
  const db = await getDb();
  const [room] = await db.select().from(liveRoom).where(and(eq(liveRoom.code, tidyCode(code)), gte(liveRoom.createdAt, new Date(Date.now() - DAY))));
  if (!room) throw new Problem("That code isn't open. Check it on the big screen.", 404);
  return room;
}

const seedOf = (id: string) => seeds.find((q) => q.id === id)!;
/** The same phone always gets the same face. */
const faceOf = (player: string) => NAMES[[...player].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % NAMES.length];

export async function joinLive(code: string, player: string) {
  const room = await getRoom(code);
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(livePlayer).where(eq(livePlayer.code, room.code));
  if (n < MOST_PLAYERS) await db.insert(livePlayer).values({ code: room.code, player }).onConflictDoNothing();
  return liveState(room.code, player);
}

export async function answerLive(code: string, a: { player: string; step: number; line: number | null; feedback: string }) {
  const room = await getRoom(code);
  if (room.step !== a.step || room.shown || room.done) throw new Problem("The results are already up for this one.", 409);
  const q = seedOf(room.questions[room.step]);
  if (a.line !== null && a.line >= q.lines.length) throw new Problem("Please pick a line.");
  const db = await getDb();
  const [joined] = await db.select().from(livePlayer).where(and(eq(livePlayer.code, room.code), eq(livePlayer.player, a.player)));
  if (!joined) throw new Problem("This round is full.", 409);
  const rubric = a.feedback ? quickCoach({ ...q, personality: q.personality as Personality, feedback: a.feedback }).rubric : null;
  const met = rubric && [rubric.withholdsAnswer.met, rubric.pointsToStep.met, rubric.asksQuestion.met, rubric.encouraging.met];
  await db.insert(liveAnswer).values({ code: room.code, step: a.step, player: a.player, line: a.line, feedback: a.feedback || null, met }).onConflictDoNothing();
  return liveState(room.code, a.player);
}

/** Moves the room on: open, results, next student, the end. `from` is what the host saw, so a double click only counts once. */
export async function nextLive(hostId: string, code: string, from: { step: number; shown: boolean }, finish: boolean) {
  const room = await getRoom(code);
  if (room.hostId !== hostId) throw new Problem("Only the person who started this round can do that.", 403);
  const last = from.step >= room.questions.length - 1;
  const to = finish || (from.shown && last) ? { done: true } : from.step < 0 || from.shown ? { step: from.step + 1, shown: false } : { shown: true };
  const db = await getDb();
  await db.update(liveRoom).set(to).where(and(eq(liveRoom.code, room.code), eq(liveRoom.step, from.step), eq(liveRoom.shown, from.shown)));
  return liveState(room.code);
}

export async function liveState(code: string, player?: string): Promise<LiveState> {
  const room = await getRoom(code);
  const db = await getDb();
  const [players, answers] = await Promise.all([
    db.select({ player: livePlayer.player }).from(livePlayer).where(eq(livePlayer.code, room.code)).orderBy(asc(livePlayer.createdAt)),
    db.select().from(liveAnswer).where(and(eq(liveAnswer.code, room.code), room.done ? sql`true` : eq(liveAnswer.step, room.step))),
  ]);
  const q = room.step < 0 ? null : seedOf(room.questions[room.step]);
  const course = q && getCourse(q.courseId);
  const mine = room.done ? undefined : answers.find((a) => a.player === player);
  const count4 = (met: boolean[] | null) => met?.filter(Boolean).length ?? 0;
  const played = room.questions.slice(0, room.step + 1).map(seedOf);
  const written = answers.filter((a) => a.met);
  return {
    code: room.code, step: room.step, total: room.questions.length, shown: room.shown, done: room.done,
    joined: players.length,
    faces: players.slice(-40).map((p) => faceOf(p.player)),
    answered: room.done ? 0 : answers.length,
    student: q && course ? { name: q.studentName, personality: q.personality as Personality, prompt: q.prompt, lines: q.lines, isCode: /computer science/i.test(course.name), context: `${course.name} · ${unitName(course, q.unitNumber)}` } : null,
    me: player && players.some((p) => p.player === player) ? { face: faceOf(player), answer: mine ? { line: mine.line, met: room.shown ? mine.met : null } : null } : null,
    result: q && room.shown && !room.done ? {
      wrongLine: q.wrongLine, correction: q.correction, misconception: q.misconception, explanation: q.explanation,
      picks: [...q.lines.keys(), null].map((line) => ({ line, count: answers.filter((a) => a.line === line).length })),
      // Only feedback that meets most of the goals goes on the big screen, which also keeps out jokes. Rude words never do.
      words: [...new Set(answers.filter((a) => count4(a.met) >= 3 && isPolite(a.feedback!)).sort((a, b) => count4(b.met) - count4(a.met)).map((a) => a.feedback!))].slice(0, 3),
    } : null,
    summary: room.done ? {
      rows: played.map((s, i) => { const here = answers.filter((a) => a.step === i); return { name: s.studentName, prompt: s.prompt, right: here.filter((a) => a.line === s.wrongLine).length, total: here.length }; }),
      wroteFeedback: written.length,
      goals: [0, 1, 2, 3].map((g) => written.filter((a) => a.met![g]).length),
      mine: answers.filter((a) => a.player === player && a.line === played[a.step]?.wrongLine).length,
    } : null,
  };
}
