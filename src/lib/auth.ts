import { NAME, OLD_SITES, SITE } from "./site";
import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous, emailOTP } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { isAdmin } from "./access";
import { getDb, type Db } from "./db";
import { emailEnabled, isCodeFor, sendCode } from "./email";
import * as schema from "./schema";

function baseURL() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}

function createAuth(db: Db) {
  return betterAuth({
    appName: NAME,
    baseURL: baseURL(),
    trustedOrigins: [SITE, ...OLD_SITES],
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      // A new password logs out every other device.
      revokeSessionsOnPasswordReset: true,
      // Resets by code too, so whoever signed up with someone else's email is out once the owner resets it.
      onPasswordReset: async ({ user }) => { await db.delete(schema.session).where(eq(schema.session.userId, user.id)); },
      password: {
        hash: (password) => hash(password),
        verify: ({ hash: stored, password }) => verify(stored, password),
      },
    },
    user: {
      // Answers, reports and sessions go with the account (on delete cascade). AI usage and questions from their own lessons have no link, so clear them here.
      deleteUser: { enabled: true, afterDelete: async (user) => { 
        await db.delete(schema.aiCall).where(eq(schema.aiCall.userId, user.id));
        await db.delete(schema.question).where(and(eq(schema.question.madeFor, user.id), eq(schema.question.source, "mine")));
      } },
    },
    // Emails go out after the response, so its timing doesn't reveal who has an account.
    advanced: { backgroundTasks: { handler: (task) => after(() => task) } },
    // Codes confirm emails and reset passwords. They can't be used to log in.
    disabledPaths: ["/sign-in/email-otp"],
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      // Each limit is per internet address, and a whole staff room shares one. Guests have no password to guess, so many can start at once.
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 10 },
        "/delete-user": { window: 60, max: 5 },
        "/email-otp/*": { window: 60, max: 5 },
        "/sign-in/anonymous": { window: 60, max: 120 },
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
          await db.update(schema.question).set({ madeFor: to }).where(eq(schema.question.madeFor, from));
          const flags = await db.select().from(schema.questionFlag).where(eq(schema.questionFlag.userId, from));
          if (flags.length) await db.insert(schema.questionFlag).values(flags.map((f) => ({ ...f, userId: to }))).onConflictDoNothing();
        },
      }),
      ...(emailEnabled()
        ? [
            emailOTP({
              expiresIn: 600,
              allowedAttempts: 5,
              storeOTP: "hashed",
              disableSignUp: true,
              sendVerificationOnSignUp: true,
              sendVerificationOTP: async ({ email, otp, type }) => {
                if (!isCodeFor(type)) return;
                await sendCode(email, otp, type).catch((error) => console.error("Email failed:", error instanceof Error ? error.message : error));
              },
            }),
          ]
        : []),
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

export type Teacher = { id: string; name: string; email: string; isGuest: boolean; confirmed: boolean; isAdmin: boolean };

export const getTeacher = cache(async (): Promise<Teacher | null> => {
  const requestHeaders = await headers();
  const session = await (await getAuth()).api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, email, isAnonymous, emailVerified } = session.user;
  const teacher = { id, name, email, isGuest: Boolean(isAnonymous), confirmed: emailVerified };
  return { ...teacher, isAdmin: isAdmin(teacher, process.env.ADMIN_EMAILS || process.env.EMAIL_USER) };
});

/** `page` is where to go once they're in. */
export async function requireTeacher(page?: string): Promise<Teacher> {
  const teacher = await getTeacher();
  if (!teacher) redirect(page ? `/login?next=${encodeURIComponent(page)}` : "/login");
  return teacher;
}

/** Everyone else gets "page not found", so the admin page doesn't give itself away. */
export async function requireAdmin(): Promise<Teacher> {
  const teacher = await requireTeacher();
  if (!teacher.isAdmin) notFound();
  return teacher;
}
