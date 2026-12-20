import "server-only";
import { z } from "zod";
import { agreed, classKey, type ClassDraft } from "../class-key";
import { levelOf, type Course, type Unit } from "../courses";
import { noteCheck } from "../key-checks";
import { plain } from "../plain";
import { ask } from "./client";
import { STUDENT_STYLE } from "./prompts";

/** Small models write muddled classes, so only the strongest free one writes. A different one checks its work first. */
const WRITER = { models: ["openai/gpt-oss-120b"] };
const CHECKER = { models: ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"] };

/** One handwritten class, so the AI sees what good looks like. */
const example = (s: ClassDraft) => `Question: ${s.prompt}
Shared misunderstanding: ${s.misconception}
${s.students.map((x) => `${x.name} (${x.issue === "group" ? "shared" : x.issue === null ? "right" : `own: ${x.issue}`}): ${x.lines.join(" / ")}`).join("\n")}
Explanation: ${s.explanation}
Correction: ${s.correction}`;

/** Writes five students' answers to one question, plus the hidden answer key. Null if the key is incomplete. */
export async function generateClass(input: { course: Course; unit: Unit; names: string[]; used: string[]; options?: string[]; avoid: string[]; like: ClassDraft; userId: string }): Promise<ClassDraft | null> {
  const { course, unit, names, used, options, avoid } = input;
  const draft = await ask({
    kind: "generate",
    userId: input.userId,
    effort: "medium",
    patient: WRITER,
    schema: z.object({
      prompt: z.string().describe("The question the class was given, under 160 characters"),
      misconception: z.string().describe("The shared misunderstanding. Exactly one of the options"),
      options: z.array(z.string()).describe("5 distinct misconceptions students have in this unit"),
      alsoFits: z.array(z.string()).describe("The other options that a teacher could also defend as the reason for the shared wrong line, word for word. A general one such as 'Confuses A with B' often covers a specific one. Empty if none"),
      students: z.array(
        z.object({
          name: z.string(),
          lines: z.array(z.string()).describe("Exactly 3 lines of work"),
          kind: z.enum(["shared", "own", "right"]).describe("shared: has the shared misunderstanding. own: a different mistake. right: fully correct"),
          wrongLine: z.number().int().nullable().describe("1-based number of the first wrong line. Always a number for shared and own. Null only for right"),
          ownMistake: z.string().nullable().describe("Only for own: their mistake in under 70 characters, starting with a verb such as Thinks. Otherwise null"),
        }),
      ).describe("Exactly 5 students"),
      explanation: z.string().describe("2 short sentences for the teacher: what the group shares, by name, and how the student with their own mistake differs"),
      correction: z.string().describe("The right idea or answer, under 120 characters"),
    }),
    system: `You write practice material for teachers. Five fictional ${levelOf(course.name)} students answer the same question. The teacher must find the ones who share one misunderstanding.

Rules:
- 2 or 3 students are "shared". They hold the same wrong belief, but say it in different words, so it takes reading to notice.
- Exactly 1 student is "own". They answer the same question, but are wrong for a clearly different reason that nobody could mistake for the shared one. It's the kind of mistake real students make on this very question, with the same numbers and facts. It doesn't have to be one of the options, so never force one in. Their last line must still answer the question that was asked.
- Everyone else is "right". Their work has no errors at all.
- Choose the misconception first. A shared student's wrong line must be the direct result of believing it.
- Prefer a misconception that says exactly what the students believe over a general one such as "Confuses A with B".
- Only one option may explain the shared students' wrong line. Read the other options before you write. If another one would also explain that line, list it under alsoFits. More than 2 there means you should pick a different misconception or question.
- For every shared student and the own student, give the number of their first wrong line.
- A mistake is never a typo, an arithmetic slip or a dropped symbol.
- Ask ONE short question, the kind a teacher writes on the board. It has one clear, checkable answer that fits in 3 short lines.
- Every line answers that question and makes sense as something a real student would hand in. Stay on the topic.
- No two students write the same sentence.
- Each line is under 110 characters, plain text. Use Unicode math such as x², √, π. Never use LaTeX or Markdown.
- For programming courses, lines may be Java code or the course's pseudocode.
- For world language courses, students write in the target language and everything else is in English.
- For art, music and capstone courses, students write a short analysis or explanation.
- Write original material. Do not reproduce College Board questions.
- Every student believes their own work is right and reaches an answer. Nobody writes "by mistake", "I forgot" or anything else that hints at an error.

This is an example of the quality to aim for, from another topic. Don't copy its question or sentences:
${example(input.like)}

${STUDENT_STYLE}`,
    input: `Course: ${course.name}
${course.unitLabel} ${unit.number}: ${unit.title}
Covers: ${unit.summary}
Student names, in this order: ${names.join(", ")}
${options ? `Use exactly these options, word for word:\n${options.map((o) => `- ${o}`).join("\n")}` : "Write the 5 options yourself: clearly different from each other, specific to this unit, under 90 characters, no final period, each starting with a verb such as Thinks, Confuses or Forgets."}
Pick the shared misunderstanding that makes the clearest short question.${used.length ? ` These were used before, so pick another if you can: ${used.join("; ")}` : ""}
${avoid.length ? `These questions are already used. Don't repeat them or combine them:\n${avoid.map((a) => `- ${a}`).join("\n")}` : ""}`,
  });

  const tidy = course.id.includes("computer-science") ? (text: string) => text : plain;
  // A choice that would also be right can't stay on the list, or a teacher could lose points for a good answer.
  const clear = (list: string[]) => list.filter((o) => o === draft.misconception || !draft.alsoFits.includes(o));
  const key = classKey(
    {
      ...draft,
      prompt: tidy(draft.prompt),
      explanation: tidy(draft.explanation),
      correction: tidy(draft.correction),
      misconception: options ? draft.misconception : plain(draft.misconception).trim(),
      options: options ? clear(options) : clear(draft.options).map((o) => plain(o).trim()),
      students: draft.students.map((s) => ({ ...s, lines: s.lines.map(tidy), ownMistake: s.ownMistake && plain(s.ownMistake) })),
    },
    names,
  );
  if (!key) console.warn("Class rejected: incomplete answer key", JSON.stringify(draft));
  return key;
}

/** A second, independent look. It judges each student without seeing the answer key, then we compare. Null if they don't agree. */
export async function verifyClass(draft: ClassDraft, course: Course, userId: string) {
  const found = await ask({
    kind: "verify",
    userId,
    effort: "medium",
    patient: CHECKER,
    schema: z.object({
      students: z.array(
        z.object({
          name: z.string(),
          reasoning: z.string().describe("Under 15 words: what is wrong, or why it's right"),
          wrongLine: z.number().int().nullable().describe("1-based number of the first line that is wrong. Null if every line is right"),
          belief: z.string().describe("If wrong: the option that best explains the error, word for word, or 'other' if no option fits. If right: 'none'"),
        }),
      ),
      fair: z.boolean().describe("True if this is one clear question with a definite answer, and every student's lines are on topic and sound like real student work. A wrong belief is expected and is still fair. False only if some work is nonsense, off topic or contradicts itself"),
    }),
    system:
      `You check student work for a subject expert. Judge each student on their own. Solve the question yourself first, and check the facts and the arithmetic. Work that is simplified but standard for a ${levelOf(course.name)} course is right. Usually one or more students are fully right. For each wrong one, give the first wrong line and pick the belief that led to it. Two students can have the same belief. Keep each note under 15 words.`,
    input: `Course: ${course.name}
Question: ${draft.prompt}

${draft.students.map((s) => `${s.name}:\n${s.lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}`).join("\n\n")}

Options:
${draft.options.map((o) => `- ${o}`).join("\n")}`,
  });
  const checked = found.fair ? agreed(draft, { students: found.students.map((f) => ({ ...f, correct: f.wrongLine === null })) }) : null;
  await noteCheck(checked !== null);
  if (!checked) console.warn("Class rejected by the second check:", JSON.stringify({ draft, found }));
  return checked;
}
