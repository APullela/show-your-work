/** Picks what a teacher should see next. Pure functions, so they're easy to test. */

export type Past = {
  unitNumber: number;
  misconception: string | null;
  lineCorrect: boolean;
  misconceptionCorrect: boolean;
};
export type Candidate = { id: string; unitNumber: number; difficulty: number; misconception: string | null };

const solved = (p: Past) => p.lineCorrect && p.misconceptionCorrect;

/** Half a level up for each solved question, half a level down for each miss. */
export function level(history: Past[]) {
  let value = 1;
  for (const p of history) value = Math.min(4, Math.max(1, value + (solved(p) ? 0.5 : -0.5)));
  return value;
}

/** 0 = always right, 1 = always missed. Recent answers count more. New topics sit at 0.5. */
export function missRate(history: Past[]) {
  let misses = 0.5;
  let weight = 1;
  history.forEach((p, i) => {
    const w = 0.8 ** (history.length - 1 - i);
    weight += w;
    if (!solved(p)) misses += w;
  });
  return misses / weight;
}

export function weightOf(c: Candidate, history: Past[], review = false) {
  const inUnit = history.filter((p) => p.unitNumber === c.unitNumber);
  const same = history.filter((p) => p.misconception === c.misconception && p.unitNumber === c.unitNumber);
  const need = 0.4 * missRate(inUnit) + 0.6 * missRate(same);
  const focus = review ? 1 - need : need;
  return (0.05 + focus ** 2) * Math.exp(-Math.abs(c.difficulty - level(inUnit)));
}

export function pick(candidates: Candidate[], history: Past[], random: () => number = Math.random) {
  if (candidates.length === 0) return undefined;
  // About one question in five reviews something the teacher is already good at.
  const review = history.length >= 5 && random() < 0.2;
  const weights = candidates.map((c) => weightOf(c, history, review));
  let roll = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}
