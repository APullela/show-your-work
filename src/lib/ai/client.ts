import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { and, count, eq, gte, ne } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "../db";
import { aiCall } from "../schema";
import { askGroq, type Patient, type Quick } from "./groq";

/** Claude is used if its key is set, otherwise Groq, which has a free plan. */
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.GROQ_API_KEY);

export class AiUnavailable extends Error {}

const limit = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

let client: Anthropic | undefined;

/** Every AI request goes through here, so the daily caps cover all of them. */
export async function ask<T extends z.ZodType>(options: {
  kind: "generate" | "verify" | "match" | "grade" | "reply" | "chat" | "later" | "recheck";
  userId: string | null;
  schema: T;
  system: string;
  input: string;
  effort?: "low" | "medium";
  quick?: Quick;
  patient?: Patient;
}): Promise<z.infer<T>> {
  if (!aiEnabled()) throw new AiUnavailable("No API key is set.");
  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [all] = await db.select({ n: count() }).from(aiCall).where(and(gte(aiCall.createdAt, since), ne(aiCall.kind, "email")));
  if (all.n >= limit("AI_DAILY_LIMIT", 600)) throw new AiUnavailable("The daily AI limit has been reached.");
  if (options.userId) {
    const [mine] = await db
      .select({ n: count() })
      .from(aiCall)
      .where(and(eq(aiCall.userId, options.userId), ne(aiCall.kind, "email"), gte(aiCall.createdAt, since)));
    if (mine.n >= limit("AI_DAILY_LIMIT_PER_USER", 120)) throw new AiUnavailable("Your daily AI limit has been reached.");
  }
  await db.insert(aiCall).values({ userId: options.userId, kind: options.kind });

  if (!process.env.ANTHROPIC_API_KEY) {
    const answer = await askGroq({ ...options, effort: options.effort ?? "low" });
    if (answer === null) throw new AiUnavailable("The AI is busy right now. Try again in a minute.");
    return answer;
  }

  client ??= new Anthropic({ timeout: 50_000, maxRetries: 1 });
  try {
    const { quick } = options;
    const response = await client.beta.messages.parse(
      {
      model: quick ? "claude-haiku-5-5" : process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
      max_tokens: 8000,
      system: options.system,
      messages: [{ role: "user", content: options.input }],
      output_config: { effort: options.effort ?? "low", format: betaZodOutputFormat(options.schema) },
      ...(!quick && { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const }),
      },
      quick && { timeout: quick.timeoutMs, maxRetries: 0 },
    );
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      throw new AiUnavailable(`No usable answer (${response.stop_reason}).`);
    }
    return response.parsed_output as z.infer<T>;
  } catch (error) {
    if (error instanceof AiUnavailable) throw error;
    if (error instanceof Anthropic.AuthenticationError) console.error("Claude rejected the API key.");
    else if (error instanceof Anthropic.RateLimitError) console.error("Claude rate limit reached.");
    else if (error instanceof Anthropic.APIError) console.error(`Claude API error ${error.status ?? ""}: ${error.message}`);
    else console.error("Claude request failed:", error);
    throw new AiUnavailable("The AI request failed.");
  }
}
