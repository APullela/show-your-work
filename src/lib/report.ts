import { getCourse, unitName } from "./courses";
import type { Result } from "./practice";
import { dayOf } from "./today";
import { average, percent, scoreOf } from "./score";
import type { Coaching, RubricKey } from "./types";

export type Bar = { key: string; label: string; detail: string; value: number; count: number };

/** The parts of a result the sums need, so the admin page doesn't have to load what teachers wrote. */
type Scored = {
  attempt: Pick<Result["attempt"], "lineCorrect" | "misconceptionCorrect" | "feedbackScore">;
  question: Pick<Result["question"], "courseId" | "unitNumber">;
};

const solved = (r: Result) => Boolean(r.attempt.lineCorrect && r.attempt.misconceptionCorrect);

function group<T>(results: T[], keyOf: (r: T) => string) {
  const groups = new Map<string, T[]>();
  for (const r of results) groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]);
  return groups;
}

export function byUnit(results: Scored[]): Bar[] {
  return [...group(results, (r) => `${r.question.courseId}/${r.question.unitNumber}`)]
    .map(([key, rows]) => {
      const course = getCourse(rows[0].question.courseId)!;
      return {
        key,
        label: unitName(course, rows[0].question.unitNumber),
        detail: course.name,
        value: average(rows.map((r) => scoreOf(r.attempt))),
        count: rows.length,
      };
    })
    .sort((a, b) => a.value - b.value);
}

export function missedMisconceptions(results: Result[]) {
  return [...group(results.filter((r) => r.question.misconception), (r) => r.question.misconception!)]
    .map(([label, rows]) => ({ label, missed: rows.filter((r) => !solved(r)).length, seen: rows.length }))
    .filter((m) => m.missed > 0)
    .sort((a, b) => b.missed - a.missed || b.missed / b.seen - a.missed / a.seen);
}

export function summary(results: Scored[]) {
  const coached = results.filter((r) => r.attempt.feedbackScore !== null);
  return {
    score: average(results.map((r) => scoreOf(r.attempt))),
    line: percent(results.filter((r) => r.attempt.lineCorrect).length, results.length),
    misconception: percent(results.filter((r) => r.attempt.misconceptionCorrect).length, results.length),
    feedback: coached.length ? average(coached.map((r) => (r.attempt.feedbackScore! / 4) * 100)) : null,
  };
}

export type Growth = { size: number; harder: boolean; rows: { label: string; doing: string; then: number; now: number }[] };

/** The first students a teacher met against the latest ones. The two groups never overlap, and under 3 each there's nothing to compare yet. */
export function growth(results: Result[]): Growth | null {
  const size = Math.min(10, Math.floor(results.length / 2));
  if (size < 3) return null;
  const [first, latest] = [results.slice(0, size), results.slice(-size)];
  const [a, b] = [summary(first), summary(latest)];
  const hard = (rows: Result[]) => rows.reduce((sum, r) => sum + r.question.difficulty, 0);
  return {
    size,
    harder: hard(latest) > hard(first),
    rows: [
      { label: "Found the line", doing: "finding the line", then: a.line, now: b.line },
      { label: "Named the idea", doing: "naming the misconception", then: a.misconception, now: b.misconception },
      ...(a.feedback !== null && b.feedback !== null ? [{ label: "Met the feedback goals", doing: "meeting the feedback goals", then: a.feedback, now: b.feedback }] : []),
    ],
  };
}

/** Minutes spent with students. Each one counts for 10 at most, so a tab left open all night doesn't add up. */
export function minutesOf(results: { attempt: { createdAt: Date; submittedAt: Date | null } }[]) {
  const ms = results.reduce((sum, { attempt: a }) => sum + (a.submittedAt ? Math.min(600_000, Math.max(0, a.submittedAt.getTime() - a.createdAt.getTime())) : 0), 0);
  return ms ? Math.max(1, Math.round(ms / 60_000)) : 0;
}

export const timeText = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`);

/** One point per session, oldest first. */
export function trend(results: Result[]) {
  return [...group(results, (r) => r.practice.id)].map(([id, rows]) => ({
    id,
    date: rows[0].practice.createdAt,
    course: getCourse(rows[0].practice.courseId)!.name,
    score: average(rows.map((r) => scoreOf(r.attempt))),
    count: rows.length,
    minutes: minutesOf(rows),
  }));
}

/** Days in a row with at least one answer, ending today or yesterday (Eastern time, like the daily student). */
export function streak(dates: Date[], now = new Date()) {
  const days = new Set(dates.map(dayOf));
  let cursor = dayOf(now);
  if (!days.has(cursor)) cursor -= 1;
  let length = 0;
  while (days.has(cursor - length)) length += 1;
  return length;
}

/** Badges a session earned: the ones missing just before it and there once it ended. */
export function newBadges(all: Result[], practiceId: string) {
  const ends = all.filter((r) => r.attempt.practiceId === practiceId).map((r) => r.attempt.submittedAt!.getTime());
  if (!ends.length) return [];
  const [start, end] = [Math.min(...ends), Math.max(...ends)];
  const at = (test: (time: number) => boolean) => {
    const rows = all.filter((r) => test(r.attempt.submittedAt!.getTime()));
    return badges(rows, streak(rows.map((r) => r.attempt.submittedAt!), new Date(end)));
  };
  const before = at((t) => t < start);
  return at((t) => t <= end).filter((b, i) => b.have >= b.need && before[i].have < b.need);
}

export type Badge = { id: "first" | "eye" | "mind" | "coach" | "clean" | "class" | "streak" | "fixer"; name: string; goal: string; have: number; need: number };

/** Small goals for the dashboard, worked out from the teacher's results. */
export function badges(results: Result[], days: number, classes: { sorted: number }[] = [], fixed = 0): Badge[] {
  const n = (test: (r: Result) => boolean) => results.filter(test).length;
  const all: Badge[] = [
    { id: "first", name: "First student", goal: "Help 1 student", have: results.length, need: 1 },
    { id: "eye", name: "Sharp eye", goal: "Find 10 wrong lines", have: n((r) => r.question.wrongLine !== null && Boolean(r.attempt.lineCorrect)), need: 10 },
    { id: "mind", name: "Mind reader", goal: "Name 10 misconceptions", have: n((r) => r.question.wrongLine !== null && Boolean(r.attempt.misconceptionCorrect)), need: 10 },
    { id: "coach", name: "Great coach", goal: "Meet all 4 feedback goals, 5 times", have: n((r) => r.attempt.feedbackScore === 4), need: 5 },
    { id: "clean", name: "Not fooled", goal: "Spot work with no mistake", have: n((r) => r.question.wrongLine === null && Boolean(r.attempt.lineCorrect)), need: 1 },
    { id: "class", name: "Reads the room", goal: "Sort 3 whole classes", have: classes.filter((c) => c.sorted === 5).length, need: 3 },
    { id: "streak", name: "On a roll", goal: "Practice 3 days in a row", have: days, need: 3 },
    { id: "fixer", name: "Comeback", goal: "Fix 5 of your mistakes", have: fixed, need: 5 },
  ];
  return all.map((b) => ({ ...b, have: Math.min(b.have, b.need) }));
}

/** Units to work on and the strongest ones, for a report. A unit at 100 never counts as one to work on. */
export function workOn<T extends { value: number }>(units: T[]) {
  const weak = units.slice(0, 4).filter((u) => u.value < 100);
  return units.length > 4 && weak.length ? { split: true, first: weak, strong: units.slice(4).reverse().slice(0, 4) } : { split: false, first: units.slice(0, 4), strong: [] as T[] };
}

const GOALS: { key: RubricKey; label: string; tip: string }[] = [
  { key: "withholdsAnswer", label: "Lets them do the thinking", tip: "Stop one step before the answer, and let them take that step." },
  { key: "pointsToStep", label: "Points to the right step", tip: "Name the line you mean, like \u201cLook at line 3 again.\u201d" },
  { key: "asksQuestion", label: "Asks a guiding question", tip: "End with a question, like \u201cWhat would happen if you tried it with a small number?\u201d" },
  { key: "encouraging", label: "Encouraging tone", tip: "Start with something they got right, and be specific about it." },
];

/** How often the teacher's feedback meets each goal, and a tip for the weakest one. Only for work that had a mistake. */
export function feedbackHabits(results: { question: { wrongLine: number | null }; attempt: { coaching: Coaching | null } }[]) {
  const given = results.flatMap((r) => (r.question.wrongLine !== null && r.attempt.coaching ? [r.attempt.coaching.rubric] : []));
  if (given.length < 3) return null;
  const rows = GOALS.map((g) => ({ ...g, value: Math.round((given.filter((r) => r[g.key].met).length / given.length) * 100) }));
  const low = rows.reduce((a, b) => (b.value < a.value ? b : a));
  return { count: given.length, rows, tip: low.value < 100 ? low.tip : null };
}
