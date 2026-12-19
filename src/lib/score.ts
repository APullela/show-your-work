type Scored = { lineCorrect: boolean | null; misconceptionCorrect: boolean | null; feedbackScore: number | null };

/** Out of 100: line 35, misconception 35, feedback 30. Without AI coaching, the first two are scaled up. */
export function scoreOf(a: Scored) {
  const diagnosis = (a.lineCorrect ? 35 : 0) + (a.misconceptionCorrect ? 35 : 0);
  if (a.feedbackScore === null) return Math.round((diagnosis / 70) * 100);
  return Math.round(diagnosis + (a.feedbackScore / 4) * 30);
}

export const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Whole-class mode, out of 100 with the same weights: sorting the students 35, misconception 35, feedback 30. */
export function classScoreOf(a: { sorted: number; misconceptionCorrect: boolean; feedbackScore: number | null }) {
  const diagnosis = (a.sorted / 5) * 35 + (a.misconceptionCorrect ? 35 : 0);
  if (a.feedbackScore === null) return Math.round((diagnosis / 70) * 100);
  return Math.round(diagnosis + (a.feedbackScore / 4) * 30);
}
