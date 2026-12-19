// Checks the answer keys of the starter questions ahead of time, so nobody waits for it later.
// Run: npm run check:questions. Safe to stop and start again. Results go in data/seed-checks.json.
// It waits out Groq's free limits, so a full run takes hours.
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { CHECKS, isChecked, readChecks, versionOf } from "./seed-checks.mjs";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const courses = Object.fromEntries(read("ap-courses.json").courses.map((c) => [c.id, c.name]));
const model = "openai/gpt-oss-120b";
const BATCH = 6;

const system =
  "You proofread answer keys for a teacher-training app. In each item, a fictional student's work has one planted mistake, or none. For each item, solve it yourself, then decide if the key is right. The key is wrong if the marked line is actually correct, if a different line introduces the first error, if another line has its own separate error, if the named misconception doesn't explain the line, if the corrected line is wrong, or if the key says there's no mistake but there is one. Lines that only follow from the marked mistake are fine. Simplified but standard textbook statements are fine. Don't fail a key over wording or style. Judge every item separately and return one result for each, in order.";
const schema = {
  type: "object", additionalProperties: false, required: ["results"],
  properties: {
    results: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["item", "problem", "correct"],
        properties: {
          item: { type: "integer" },
          problem: { type: "string", description: "Under 25 words: what is wrong with the key, or 'none'" },
          correct: { type: "boolean" },
        },
      },
    },
  },
};
const describe = (q, i) => `ITEM ${i + 1}
Course: ${courses[q.courseId]}
Question: ${q.prompt}
Student work:
${q.lines.map((l, n) => `${n + 1}. ${l}`).join("\n")}
Answer key: ${q.wrongLine === null ? "No mistake. Every line is correct." : `Line ${q.wrongLine + 1} is wrong. Misconception: ${q.misconception}. Corrected line: ${q.correction}`}`;

async function check(batch) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      reasoning_effort: "medium",
      max_completion_tokens: 6000,
      messages: [{ role: "system", content: system }, { role: "user", content: batch.map(describe).join("\n\n") }],
      response_format: { type: "json_schema", json_schema: { name: "checks", strict: true, schema } },
    }),
  });
  // The live site shares this free daily limit, and teachers come first.
  if (response.status === 429) return { wait: 3600 };
  const spare = Number(response.headers.get("x-ratelimit-remaining-requests") ?? 0);
  if (!response.ok) return { wait: 60, error: `${response.status} ${(await response.text()).slice(0, 200)}` };
  try {
    const { results } = JSON.parse((await response.json()).choices[0].message.content);
    if (results.length === batch.length && results.every((r, i) => r.item === i + 1)) return { results, spare };
  } catch {}
  return { wait: 60, error: "The answer had the wrong shape." };
}

const todo = read("seed-questions.json").filter((q) => !isChecked(q, readChecks()));
console.log(`${todo.length} questions to check.`);
let errors = 0;
while (todo.length && errors < 8) {
  const batch = todo.slice(0, BATCH);
  const { results, spare, wait, error } = await check(batch).catch((e) => ({ wait: 60, error: e.message }));
  if (results) {
    errors = 0;
    const checks = readChecks();
    results.forEach((r, i) => {
      checks[batch[i].id] = { version: versionOf(batch[i]), ok: r.correct, ...(!r.correct && { problem: r.problem }) };
      if (!r.correct) console.log(`Doubt: ${batch[i].id}: ${r.problem}`);
    });
    writeFileSync(CHECKS, JSON.stringify(checks, null, 1) + "\n");
    todo.splice(0, BATCH);
    console.log(`${todo.length} left.`);
    if (spare < 50 && todo.length) await sleep(3600_000);
  } else {
    if (error) { errors++; console.log(error); }
    await sleep((wait + 2) * 1000);
  }
}
console.log(todo.length ? "Stopped early. Run it again to finish." : "All checked.");
