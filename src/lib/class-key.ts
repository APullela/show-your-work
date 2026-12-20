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

/** Copied answers give the group away without any reading. Only for prose: correct math is bound to look alike. */
const copied = (students: { lines: string[] }[]) =>
  students.some((a, i) => students.slice(i + 1).some((b) => a.lines.some((l) => l.length > 25 && b.lines.some((m) => l.toLowerCase() === m.toLowerCase() || (l.length > 45 && alike([l], [m]) > 0.85)))));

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
    options.length >= 4 &&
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

type Checked = { students: { name: string; correct: boolean }[]; sharedBy: string[]; sharedBelief: string };

/** Does a checker who never saw the key sort the students the same way, and name the same idea? */
export const sameKey = (key: ClassDraft, found: Checked) =>
  found.sharedBelief.trim() === key.misconception &&
  key.students.every((s) => {
    const seen = found.students.find((f) => f.name === s.name);
    return seen !== undefined && seen.correct === (s.issue === null) && found.sharedBy.includes(s.name) === (s.issue === "group");
  });
