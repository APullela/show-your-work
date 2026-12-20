import { bigint, bigserial, boolean, integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import type { ChatMessage, Coaching, StudentReply, FirstTry, Focus, Later, PracticeMode, QuestionNote, ClassStudent } from "./types";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const created = () => ts("created_at").notNull().defaultNow();
const updated = () => ts("updated_at").notNull().defaultNow();

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  createdAt: created(),
  updatedAt: updated(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: ts("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: created(),
  updatedAt: updated(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: created(),
  updatedAt: updated(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: created(),
  updatedAt: updated(),
});

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const question = pgTable("question", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull(),
  unitNumber: integer("unit_number").notNull(),
  difficulty: integer("difficulty").notNull(),
  studentName: text("student_name").notNull(),
  personality: text("personality").notNull(),
  prompt: text("prompt").notNull(),
  lines: jsonb("lines").$type<string[]>().notNull(),
  wrongLine: integer("wrong_line"),
  misconception: text("misconception"),
  options: jsonb("options").$type<string[]>().notNull(),
  explanation: text("explanation").notNull(),
  correction: text("correction"),
  source: text("source").notNull().default("ai"),
  checked: text("checked").$type<"ok" | "bad">(),
  madeFor: text("made_for"),
  createdAt: created(),
});

export const practice = pgTable("practice", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  courseId: text("course_id").notNull(),
  unitNumber: integer("unit_number"),
  total: integer("total").notNull().default(5),
  mode: text("mode").$type<PracticeMode>(),
  focus: jsonb("focus").$type<Focus[]>(),
  createdAt: created(),
  finishedAt: ts("finished_at"),
});

export const attempt = pgTable("attempt", {
  id: text("id").primaryKey(),
  practiceId: text("practice_id").notNull(),
  userId: text("user_id").notNull(),
  questionId: text("question_id").notNull(),
  position: integer("position").notNull(),
  lineGuess: integer("line_guess"),
  misconceptionGuess: text("misconception_guess"),
  feedback: text("feedback"),
  lineCorrect: boolean("line_correct"),
  misconceptionCorrect: boolean("misconception_correct"),
  feedbackScore: integer("feedback_score"),
  coaching: jsonb("coaching").$type<Coaching>(),
  studentReply: jsonb("student_reply").$type<StudentReply>(),
  firstTry: jsonb("first_try").$type<FirstTry>(),
  retries: integer("retries").notNull().default(0),
  hintUsed: boolean("hint_used").notNull().default(false),
  later: jsonb("later").$type<Later>(),
  chat: jsonb("chat").$type<ChatMessage[]>().notNull().default([]),
  createdAt: created(),
  note: text("note").$type<QuestionNote>(),
  submittedAt: ts("submitted_at"),
});

export const questionFlag = pgTable(
  "question_flag",
  {
    questionId: text("question_id").notNull(),
    userId: text("user_id").notNull(),
    createdAt: created(),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.userId] })],
);

export const aiCall = pgTable("ai_call", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: text("user_id"),
  kind: text("kind").notNull(),
  createdAt: created(),
});

export const keyCheck = pgTable("key_check", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  passed: boolean("passed").notNull(),
  createdAt: created(),
});

export const classAttempt = pgTable("class_attempt", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  setId: text("set_id").notNull(),
  /** Positions of the students the teacher grouped together */
  picked: jsonb("picked").$type<number[]>().notNull(),
  misconceptionGuess: text("misconception_guess").notNull(),
  feedback: text("feedback").notNull(),
  /** How many of the five students were sorted correctly */
  sorted: integer("sorted").notNull(),
  misconceptionCorrect: boolean("misconception_correct").notNull(),
  feedbackScore: integer("feedback_score"),
  coaching: jsonb("coaching").$type<Coaching>(),
  retries: integer("retries").notNull().default(0),
  createdAt: created(),
});

/** Classes written by AI. The handwritten ones are in data/class-sets.json. */
export const classSet = pgTable("class_set", {
  id: text("id").primaryKey(),
  courseId: text("course_id").notNull(),
  unitNumber: integer("unit_number").notNull(),
  prompt: text("prompt").notNull(),
  wrongLine: integer("wrong_line").notNull(),
  misconception: text("misconception").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  explanation: text("explanation").notNull(),
  correction: text("correction").notNull(),
  students: jsonb("students").$type<ClassStudent[]>().notNull(),
  madeFor: text("made_for"),
  createdAt: created(),
});

export const reportShare = pgTable("report_share", {
  ownerId: text("owner_id").primaryKey(),
  code: text("code").notNull(),
  createdAt: created(),
});

export const reportLink = pgTable(
  "report_link",
  {
    viewerId: text("viewer_id").notNull(),
    ownerId: text("owner_id").notNull(),
    createdAt: created(),
  },
  (t) => [primaryKey({ columns: [t.viewerId, t.ownerId] })],
);

/** A live round: a student on a big screen, and phones that join with the code. */
export const liveRoom = pgTable("live_room", {
  code: text("code").primaryKey(),
  hostId: text("host_id").notNull(),
  /** Ids of ready-made students, in order */
  questions: jsonb("questions").$type<string[]>().notNull(),
  /** -1 while people join */
  step: integer("step").notNull().default(-1),
  shown: boolean("shown").notNull().default(false),
  done: boolean("done").notNull().default(false),
  createdAt: created(),
});

export const livePlayer = pgTable(
  "live_player",
  { code: text("code").notNull(), player: text("player").notNull(), createdAt: created() },
  (t) => [primaryKey({ columns: [t.code, t.player] })],
);

export const liveAnswer = pgTable(
  "live_answer",
  {
    code: text("code").notNull(),
    step: integer("step").notNull(),
    player: text("player").notNull(),
    line: integer("line"),
    feedback: text("feedback"),
    met: jsonb("met").$type<boolean[]>(),
  },
  (t) => [primaryKey({ columns: [t.code, t.step, t.player] })],
);
