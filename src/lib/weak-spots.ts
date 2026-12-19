import type { Focus } from "./types";

/** The few fields needed from a result, so this stays easy to test. */
type Seen = {
  attempt: { lineCorrect: boolean | null; misconceptionCorrect: boolean | null };
  question: { id: string; courseId: string; unitNumber: number; misconception: string | null };
};
export type Mistake = Focus & { courseId: string; missed: number; fixed: boolean };

/**
 * Every misconception the teacher has missed at least once, newest first. It's fixed when their latest try solved it.
 * `results` are oldest first. Work with no mistake has no misconception to name, so it's left out.
 */
export function mistakes(results: Seen[], hidden: Set<string> = new Set()): Mistake[] {
  const found = new Map<string, Mistake>();
  for (const { attempt: a, question: q } of results) {
    if (!q.misconception || hidden.has(q.id)) continue;
    const key = JSON.stringify([q.courseId, q.unitNumber, q.misconception]);
    const before = found.get(key);
    const solved = Boolean(a.lineCorrect && a.misconceptionCorrect);
    if (!before && solved) continue;
    found.delete(key);
    found.set(key, {
      courseId: q.courseId,
      unitNumber: q.unitNumber,
      misconception: q.misconception,
      questionId: q.id,
      missed: (before?.missed ?? 0) + (solved ? 0 : 1),
      fixed: solved,
    });
  }
  return [...found.values()].reverse();
}

export function shuffle<T>(items: T[], random: () => number = Math.random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
