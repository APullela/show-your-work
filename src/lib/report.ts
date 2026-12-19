import { getCourse, unitName } from "./courses";
import type { Result } from "./practice";
import { average, percent, scoreOf } from "./score";

export type Bar = { key: string; label: string; detail: string; value: number; count: number };

const solved = (r: Result) => Boolean(r.attempt.lineCorrect && r.attempt.misconceptionCorrect);

function group(results: Result[], keyOf: (r: Result) => string) {
  const groups = new Map<string, Result[]>();
  for (const r of results) groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]);
  return groups;
}

export function byUnit(results: Result[]): Bar[] {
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

export function summary(results: Result[]) {
  const coached = results.filter((r) => r.attempt.feedbackScore !== null);
  return {
    score: average(results.map((r) => scoreOf(r.attempt))),
    line: percent(results.filter((r) => r.attempt.lineCorrect).length, results.length),
    misconception: percent(results.filter((r) => r.attempt.misconceptionCorrect).length, results.length),
    feedback: coached.length ? average(coached.map((r) => (r.attempt.feedbackScore! / 4) * 100)) : null,
  };
}

/** One point per session, oldest first. */
export function trend(results: Result[]) {
  return [...group(results, (r) => r.practice.id)].map(([id, rows]) => ({
    id,
    date: rows[0].practice.createdAt,
    course: getCourse(rows[0].practice.courseId)!.name,
    score: average(rows.map((r) => scoreOf(r.attempt))),
    count: rows.length,
  }));
}

/** Days in a row with at least one answer, ending today or yesterday (UTC). */
export function streak(dates: Date[], now = new Date()) {
  const day = (d: Date) => Math.floor(d.getTime() / 86_400_000);
  const days = new Set(dates.map(day));
  let cursor = day(now);
  if (!days.has(cursor)) cursor -= 1;
  let length = 0;
  while (days.has(cursor - length)) length += 1;
  return length;
}
