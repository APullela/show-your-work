import type { ClassStudent } from "./types";

export type ClassDraft = {
  prompt: string;
  wrongLine: number;
  misconception: string;
  options: string[];
  explanation: string;
  correction: string;
  students: ClassStudent[];
};

/** How much two answers overlap, from 0 to 1, counting the words they share. */
function alike(a: string[], b: string[]) {
  const words = (lines: string[]) => new Set(lines.join(" ").toLowerCase().match(/[\p{L}\p{N}²³⁴]+/gu) ?? []);
  const [x, y] = [words(a), words(b)];
  return x.intersection(y).size / Math.max(1, Math.min(x.size, y.size));
}

/** Copied answers give the group away without any reading, so no two students share a line, and the group can't even come close. */
const copied = (students: { lines: string[]; kind: string }[]) =>
  students.some((a, i) => students.slice(i + 1).some((b) => a.lines.some((l) => l.length > 25 && b.lines.some((m) => l.toLowerCase() === m.toLowerCase() || (a.kind === "shared" && b.kind === "shared" && l.length > 45 && alike([l], [m]) > 0.85)))));

type Written = Omit<ClassDraft, "wrongLine" | "students"> & {
  students: { name: string; lines: string[]; kind: "shared" | "own" | "right"; wrongLine: number | null; ownMistake: string | null }[];
};

/** Turns what the AI wrote into a class with an answer key. Null if anything is missing or unfair. */
export function classKey(written: Written, names: string[]): ClassDraft | null {
  const { students, options, misconception, prompt, explanation, correction } = written;
  const shared = students.filter((s) => s.kind === "shared");
  const own = students.filter((s) => s.kind === "own");
  const fair =
    students.length === 5 &&
    students.every((s, i) => s.name === names[i] && s.lines.length >= 2 && s.lines.length <= 5 && s.lines.every((l) => l.trim())) &&
    (shared.length === 2 || shared.length === 3) &&
    own.length === 1 &&
    Boolean(own[0].ownMistake?.trim()) &&
    own[0].ownMistake !== misconception &&
    prompt.length <= 260 &&
    !copied(students) &&
    new Set(options).size === options.length &&
    options.length >= 3 &&
    options.includes(misconception) &&
    [prompt, explanation, correction].every((t) => t.trim());
  if (!fair) return null;
  const wrongLine = (shared[0].wrongLine ?? 0) - 1;
  if (wrongLine < 0 || wrongLine >= shared[0].lines.length) return null;
  return {
    prompt, misconception, options, explanation, correction, wrongLine,
    students: students.map((s) => ({ name: s.name, lines: s.lines, issue: s.kind === "shared" ? "group" : s.kind === "right" ? null : s.ownMistake })),
  };
}

type Checked = { students: { name: string; correct: boolean; belief: string }[] };

/**
 * Does a checker who never saw the key sort the students the same way, and name the same idea? Null if not.
 * When it picks another choice for part of the group, that choice fits too, so it comes off the list. Otherwise a teacher could lose points for a good answer.
 */
export function agreed(key: ClassDraft, found: Checked): ClassDraft | null {
  const seen = key.students.map((s) => ({ issue: s.issue, ...found.students.find((f) => f.name === s.name) }));
  if (seen.some((s) => s.correct !== (s.issue === null))) return null;
  const ideas = (group: boolean) => seen.filter((s) => !s.correct && (s.issue === "group") === group).map((s) => s.belief!.trim());
  const [shared, own] = [ideas(true), ideas(false)];
  if (!shared.includes(key.misconception) || own.some((o) => shared.includes(o))) return null;
  const options = key.options.filter((o) => o === key.misconception || !shared.includes(o));
  return options.length >= 3 && shared.every((o) => key.options.includes(o)) ? { ...key, options } : null;
}
