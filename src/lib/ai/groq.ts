import "server-only";
import { z } from "zod";

/** Groq's free plan limits each model separately, so a busy model hands over to the next one. */
const MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];

function toSchema(schema: z.ZodType) {
  // Strict mode accepts a small part of JSON Schema, so drop what it doesn't need.
  return JSON.parse(
    JSON.stringify(z.toJSONSchema(schema), (key, value) => (["$schema", "minimum", "maximum"].includes(key) ? undefined : value)),
  );
}

/** For checks that must be fast: which models to try, and when to give up. */
export type Quick = { models: string[]; timeoutMs: number };

/** For work that must be good: only these models, and a short wait when one has hit its limit for this minute. */
export type Patient = { models: string[] };
const PATIENT_MS = 35_000;

const waitTime = (message: string) => {
  const [, minutes, seconds] = message.match(/try again in (?:(\d+)m)?([\d.]+)s/) ?? [];
  return seconds ? (Number(minutes ?? 0) * 60 + Number(seconds)) * 1000 + 300 : Infinity;
};

/** Returns null if every model fails. */
export async function askGroq<T extends z.ZodType>(options: {
  schema: T;
  system: string;
  input: string;
  effort: "low" | "medium";
  quick?: Quick;
  patient?: Patient;
}): Promise<z.infer<T> | null> {
  const base = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
  const models = process.env.GROQ_MODEL ? [process.env.GROQ_MODEL] : (options.quick?.models ?? options.patient?.models ?? MODELS);
  const limit = options.quick?.timeoutMs ?? (options.patient ? PATIENT_MS : 50_000);
  const deadline = Date.now() + limit;
  const signal = AbortSignal.timeout(limit);
  const queue = [...models];
  const waited = new Set<string>();
  for (let model = queue.shift(); model; model = queue.shift()) {
    try {
      const response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        signal,
        headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: options.system },
            { role: "user", content: options.input },
          ],
          max_completion_tokens: 4000,
          ...(model.startsWith("openai/gpt-oss") && { reasoning_effort: options.effort }),
          response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: toSchema(options.schema) } },
        }),
      });
      if (!response.ok) {
        const message = await response.text();
        console.error(`Groq ${model} returned ${response.status}: ${message.slice(0, 300)}`);
        if (response.status === 401) return null;
        // Leave time to write the answer after the wait.
        if (options.patient && response.status === 429 && !waited.has(model) && Date.now() + waitTime(message) < deadline - 8_000) {
          waited.add(model);
          await new Promise((done) => setTimeout(done, waitTime(message)));
          queue.unshift(model);
        }
        continue;
      }
      const data = await response.json();
      const parsed = options.schema.safeParse(JSON.parse(data.choices?.[0]?.message?.content ?? "null"));
      if (parsed.success) return parsed.data;
      console.error(`Groq ${model} gave an answer in the wrong shape.`);
    } catch (error) {
      console.error(`Groq ${model} failed:`, error instanceof Error ? error.message : error);
      if (signal.aborted) return null;
    }
  }
  return null;
}
