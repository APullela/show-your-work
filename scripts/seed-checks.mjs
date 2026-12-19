// Which starter questions have already been checked by AI. A verdict only counts for the exact text it was given.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const CHECKS = new URL("../data/seed-checks.json", import.meta.url);
export const readChecks = () => JSON.parse(readFileSync(CHECKS, "utf8"));
export const versionOf = (q) =>
  createHash("sha256").update(JSON.stringify([q.prompt, q.lines, q.wrongLine, q.misconception, q.correction])).digest("hex").slice(0, 12);
export const isChecked = (q, checks) => checks[q.id]?.version === versionOf(q);
