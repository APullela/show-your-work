import "server-only";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import seeds from "../../data/seed-questions.json";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const cache = globalThis as unknown as { __wopDb?: Promise<Db> };

/**
 * DATABASE_URL set: use that Postgres (run `npm run db:setup` once).
 * Not set: use an embedded Postgres saved in .data/, so the app runs with no setup.
 */
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return drizzlePg(new Pool({ connectionString: url, max: 5 }), { schema });

  if (process.env.VERCEL) throw new Error("DATABASE_URL is required when deployed.");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = path.join(process.cwd(), ".data", "pglite");
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  await client.exec(readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  const db = drizzle(client, { schema }) as unknown as Db;
  await seed(db);
  return db;
}

export async function seed(db: Db) {
  await db
    .insert(schema.question)
    .values(seeds.map((q) => ({ ...q, source: "seed" })))
    .onConflictDoUpdate({
      target: schema.question.id,
      set: {
        prompt: sql`excluded.prompt`,
        lines: sql`excluded.lines`,
        wrongLine: sql`excluded.wrong_line`,
        misconception: sql`excluded.misconception`,
        options: sql`excluded.options`,
        explanation: sql`excluded.explanation`,
        correction: sql`excluded.correction`,
        difficulty: sql`excluded.difficulty`,
        // An edited question needs a new recheck.
        checked: sql`case when question.lines = excluded.lines and question.prompt = excluded.prompt and question.wrong_line is not distinct from excluded.wrong_line and question.misconception is not distinct from excluded.misconception then question.checked end`,
      },
    });
}

export function getDb(): Promise<Db> {
  cache.__wopDb ??= connect().catch((error) => {
    cache.__wopDb = undefined;
    throw error;
  });
  return cache.__wopDb;
}
