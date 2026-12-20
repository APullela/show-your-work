import seeds from "../../data/seed-questions.json";

// Short ones that make sense without their question.
const PICKS = [
  "seed-grades-3-5-math-1", "seed-grades-3-5-science-3", "seed-algebra-1-4", "seed-bio-6-1", "seed-grades-3-5-math-2", "seed-ap-chemistry-1", "seed-grades-6-8-math-3",
  "seed-grades-6-8-science-1", "seed-grades-6-8-math-4", "seed-ap-physics-2-algebra-based-1", "seed-grades-3-5-science-4", "seed-ap-physics-c-mechanics-2",
];
export type Wrong = { id: string; wrong: string; right: string };
export const pile: Wrong[] = PICKS.map((id) => {
  const q = seeds.find((s) => s.id === id)!;
  return { id, wrong: q.misconception!, right: id === "seed-grades-3-5-science-4" ? q.correction! : q.explanation! };
});
