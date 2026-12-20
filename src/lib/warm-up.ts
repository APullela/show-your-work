import later from "../../data/week-later.json";
import seeds from "../../data/seed-questions.json";
import { getCourse } from "./courses";
import { shuffle } from "./weak-spots";

export type Card = { id: string; course: string; courseId: string; unit: number; name: string; prompt: string; line: string; options: string[]; answer: string; isCode: boolean };

const next = later as Record<string, { prompt: string; wrong: string }>;
/** These lines only make sense next to the rest of the work. */
const NEEDS_MORE = new Set(["seed-csa-2-2", "seed-csa-2-3", "seed-csa-2-3-later", "seed-csa-4-4-later", "seed-algebra-1-3-later", "seed-ap-calculus-bc-1-later"]);
/** The line has to make sense without the ones before it, so long code and very short lines stay out. */
const clear = (line: string) => line.trim().length >= 12;

/** Every ready-made student gives two cards: their own wrong line, and the one from a week later. */
const ALL = seeds.filter((q) => q.wrongLine !== null).flatMap((q) => {
  const course = getCourse(q.courseId)!;
  const base = { course: course.name, courseId: q.courseId, unit: q.unitNumber, name: q.studentName, answer: q.misconception!, others: q.options.filter((o) => o !== q.misconception), category: course.category, isCode: /computer science/i.test(course.name) };
  return [
    { ...base, id: q.id, prompt: q.prompt, line: q.lines[q.wrongLine!].trim() },
    { ...base, id: `${q.id}-later`, prompt: next[q.id].prompt, line: next[q.id].wrong.trim() },
  ].filter((c) => !NEEDS_MORE.has(c.id) && clear(c.line) && c.prompt.length < 190);
});

export const SUBJECTS = [...new Set(ALL.map((c) => c.category))];

/** A fresh, shuffled stack. "all" leaves out world languages, which not everyone can read. Nobody comes back until everyone has had a turn. */
export function deal(category: string, size: number): Card[] {
  const seen = new Set<string>();
  const again: typeof ALL = [];
  const first = shuffle(ALL.filter((c) => category === "all" ? c.category !== "World Languages and Cultures" : c.category === category)).filter((c) => {
    const who = c.id.replace(/-later$/, "");
    if (seen.has(who)) { again.push(c); return false; }
    seen.add(who);
    return true;
  });
  return [...first, ...again]
    .slice(0, size)
    .map((c) => ({ id: c.id, course: c.course, courseId: c.courseId, unit: c.unit, name: c.name, prompt: c.prompt, line: c.line, answer: c.answer, isCode: c.isCode, options: shuffle([c.answer, ...shuffle(c.others).slice(0, 2)]) }));
}
