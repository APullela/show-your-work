import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, type Db } from "./db";
import * as schema from "./schema";

function baseURL() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}

function createAuth(db: Db) {
  return betterAuth({
    appName: "Wrong on Purpose",
    baseURL: baseURL(),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      password: {
        hash: (password) => hash(password),
        verify: ({ hash: stored, password }) => verify(stored, password),
      },
    },
    user: {
      // Answers, reports and sessions go with the account (on delete cascade). AI usage rows have no link, so clear them here.
      deleteUser: { enabled: true, afterDelete: async (user) => { await db.delete(schema.aiCall).where(eq(schema.aiCall.userId, user.id)); } },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/delete-user": { window: 60, max: 5 },
        "/sign-in/anonymous": { window: 60, max: 5 },
        "/get-session": false,
      },
    },
    plugins: [
      anonymous({
        generateName: () => "Guest teacher",
        // A guest who signs up keeps everything they've done so far.
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          const from = anonymousUser.user.id;
          const to = newUser.user.id;
          await db.update(schema.practice).set({ userId: to }).where(eq(schema.practice.userId, from));
          await db.update(schema.attempt).set({ userId: to }).where(eq(schema.attempt.userId, from));
          await db.update(schema.classAttempt).set({ userId: to }).where(eq(schema.classAttempt.userId, from));
          const flags = await db.select().from(schema.questionFlag).where(eq(schema.questionFlag.userId, from));
          if (flags.length) await db.insert(schema.questionFlag).values(flags.map((f) => ({ ...f, userId: to }))).onConflictDoNothing();
        },
      }),
      nextCookies(),
    ],
  });
}

let instance: Promise<ReturnType<typeof createAuth>> | undefined;
export function getAuth() {
  instance ??= getDb()
    .then(createAuth)
    .catch((error) => {
      instance = undefined;
      throw error;
    });
  return instance;
}

export type Teacher = { id: string; name: string; email: string; isGuest: boolean };

export const getTeacher = cache(async (): Promise<Teacher | null> => {
  const requestHeaders = await headers();
  const session = await (await getAuth()).api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, email, isAnonymous } = session.user;
  return { id, name, email, isGuest: Boolean(isAnonymous) };
});

export async function requireTeacher(): Promise<Teacher> {
  const teacher = await getTeacher();
  if (!teacher) redirect("/login");
  return teacher;
}
