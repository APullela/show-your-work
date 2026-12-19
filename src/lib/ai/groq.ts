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

/** Returns null if every model fails. */
export async function askGroq<T extends z.ZodType>(options: {
  schema: T;
  system: string;
  input: string;
  effort: "low" | "medium";
  quick?: Quick;
}): Promise<z.infer<T> | null> {
  const base = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
  const models = process.env.GROQ_MODEL ? [process.env.GROQ_MODEL] : (options.quick?.models ?? MODELS);
  const signal = AbortSignal.timeout(options.quick?.timeoutMs ?? 50_000);
  for (const model of models) {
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
        console.error(`Groq ${model} returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
        if (response.status === 401) return null;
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
