export const PERSONALITIES = ["rushed", "overconfident", "anxious", "careful", "chatty"] as const;
export type Personality = (typeof PERSONALITIES)[number];
export type Mood = "neutral" | "confused" | "happy";

export type RubricKey = "withholdsAnswer" | "pointsToStep" | "asksQuestion" | "encouraging";
export type Coaching = {
  rubric: Record<RubricKey, { met: boolean; why: string }>;
  tip: string;
  /** True when simple rules wrote this because the AI was busy */
  quick?: boolean;
};
export type StudentReply = { text: string; understood: boolean };
/** The feedback a teacher wrote before improving it. */
export type FirstTry = { feedback: string; score: number };
/** How many times a teacher can improve their feedback to one student. */
export const MAX_RETRIES = 2;
/** A new question on the same idea, a week after the feedback. `wrongLine` is null if the idea stuck. */
export type Later = { outcome: "stuck" | "told" | "lost"; prompt: string; lines: string[]; wrongLine: number | null; correction: string | null };
export type Retry = { coaching: Coaching; before: number; score: number; improved: boolean };
export type ChatMessage = { from: "teacher" | "student"; text: string; understood?: boolean };
/** How many more messages a teacher can send after the first reply. */
export const MAX_CHAT = 6;

/** What the browser gets before submitting. Contains nothing from the answer key. */
export type PublicQuestion = {
  attemptId: string;
  position: number;
  total: number;
  context: string;
  studentName: string;
  personality: Personality;
  prompt: string;
  lines: string[];
  options: string[];
  isCode: boolean;
  /** Graph paper or engineering paper, by subject. Lined paper when it's missing. */
  paper?: "graph" | "lab";
  /** Can be read aloud in English: code and other languages can't */
  canRead: boolean;
  note: QuestionNote | null;
};

/** Where a question came from in a weak-spots session: written for this teacher, from the bank, or seen before. */
export type QuestionNote = "new" | "bank" | "again" | "today" | "mine" | "sent";
export type PracticeMode = "fix" | "fresh" | "today" | "mine" | "sent";
/** One missed idea to practice again, and the question it was missed on. */
export type Focus = { unitNumber: number; misconception: string; questionId: string };

export type AnswerResult = {
  lineCorrect: boolean;
  misconceptionCorrect: boolean;
  wrongLine: number | null;
  misconception: string | null;
  explanation: string;
  correction: string | null;
  aiEnabled: boolean;
};

/** Whole-class mode: what the browser gets before submitting. */
/** `issue`: "group" shares the misunderstanding, null is right, and anything else is their own mistake. */
export type ClassStudent = { name: string; lines: string[]; issue: string | null };
export type PublicClass = {
  id: string;
  courseId: string;
  courseName: string;
  byAi: boolean;
  context: string;
  prompt: string;
  students: { name: string; lines: string[] }[];
  options: string[];
  isCode: boolean;
};
export type ClassResult = {
  attemptId: string;
  sorted: number;
  misconceptionCorrect: boolean;
  misconception: string;
  explanation: string;
  correction: string;
  /** One per student: "group", their own separate problem, or null if their work is right */
  issues: (string | null)[];
  aiEnabled: boolean;
};
