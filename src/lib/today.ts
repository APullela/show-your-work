/** A fixed shuffle: the same id always gets the same place, so the daily order looks random but never changes. */
const place = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export const DAY = 86_400_000;
/** Days start at midnight Eastern standard time, so the student never changes in the middle of an evening in the US. */
export const DAY_ZONE = "Etc/GMT+5";
const START = 5 * 3_600_000;
export const dayOf = (date: Date) => Math.floor((date.getTime() - START) / DAY);

/** Everyone gets the same student on the same day (Eastern time). It goes through them all before any comes back. */
export function studentOfTheDay<T extends { id: string }>(all: T[], now = new Date()): T {
  const order = [...all].sort((a, b) => place(a.id) - place(b.id) || a.id.localeCompare(b.id));
  return order[dayOf(now) % order.length];
}

/** The start and end of the day a date falls in. */
export const dayAround = (date: Date): [from: Date, to: Date] => [0, 1].map((n) => new Date((dayOf(date) + n) * DAY + START)) as [Date, Date];

/** How many teachers have to answer before anyone sees the picks, so nobody's single answer stands out. */
export const ENOUGH = 3;

/** What every teacher picked for today's student. It holds counts only, never names. */
export type Crowd = {
  total: number;
  /** One row per line, then "no mistake" as null */
  picks: { line: number | null; count: number; right: boolean; yours: boolean }[];
};

export function crowd(guesses: (number | null)[], lineCount: number, wrongLine: number | null, yours: number | null): Crowd {
  const lines = [...Array(lineCount).keys(), null];
  return { total: guesses.length, picks: guesses.length < ENOUGH ? [] : lines.map((line) => ({ line, count: guesses.filter((g) => g === line).length, right: line === wrongLine, yours: line === yours })) };
}
