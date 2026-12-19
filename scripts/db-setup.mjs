// Creates tables and loads the starter questions into DATABASE_URL.
// Does nothing when DATABASE_URL is missing (local development uses PGlite).
import { readFileSync } from "node:fs";
import pg from "pg";
import { isChecked, readChecks } from "./seed-checks.mjs";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("No DATABASE_URL: skipping. Local development uses the built-in database.");
  process.exit(0);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
const seeds = JSON.parse(readFileSync(new URL("../data/seed-questions.json", import.meta.url), "utf8"));
for (const q of seeds) {
  await client.query(
    `insert into question (id, course_id, unit_number, difficulty, student_name, personality, prompt, lines, wrong_line, misconception, options, explanation, correction, source)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'seed')
     on conflict (id) do update set difficulty=excluded.difficulty, prompt=excluded.prompt, lines=excluded.lines, wrong_line=excluded.wrong_line,
       misconception=excluded.misconception, options=excluded.options, explanation=excluded.explanation, correction=excluded.correction,
       checked=case when question.lines = excluded.lines and question.prompt = excluded.prompt and question.wrong_line is not distinct from excluded.wrong_line and question.misconception is not distinct from excluded.misconception then question.checked end`,
    [q.id, q.courseId, q.unitNumber, q.difficulty, q.studentName, q.personality, q.prompt, JSON.stringify(q.lines), q.wrongLine, q.misconception, JSON.stringify(q.options), q.explanation, q.correction],
  );
}
// Questions that already passed the check don't need one while a teacher waits.
const checks = readChecks();
const passed = seeds.filter((q) => isChecked(q, checks) && checks[q.id].ok).map((q) => q.id);
await client.query("update question set checked = 'ok' where id = any($1)", [passed]);
await client.end();
console.log(`Database ready with ${seeds.length} starter questions, ${passed.length} already checked.`);
