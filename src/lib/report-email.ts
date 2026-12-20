import { getCourse } from "./courses";
import type { Result } from "./practice";
import { byUnit, missedMisconceptions, summary } from "./report";
import { scoreOf } from "./score";
import { NAME, SITE } from "./site";

export type Email = { subject: string; text: string; html: string };

/** Student work and feedback are written by people and AI, so nothing goes into the email as code. */
export const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const INK = "#1c1d3b";
const row = (label: string, detail: string, value: string) =>
  `<tr><td style="padding:10px 0;border-top:1px solid #d5d5e0"><b>${safe(label)}</b>${detail && `<br><span style="color:#55567a;font-size:15px">${safe(detail)}</span>`}</td><td align="right" valign="top" style="padding:10px 0 10px 16px;border-top:1px solid #d5d5e0;white-space:nowrap"><b>${safe(value)}</b></td></tr>`;
const table = (title: string, rows: string[]) => (rows.length ? `<h2 style="font-size:19px;margin:28px 0 8px">${title}</h2><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows.join("")}</table>` : "");

function page(title: string, under: string, score: number, body: string, path: string) {
  return `<div style="background:#ffd23f;padding:28px 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.45;color:${INK}"><div style="max-width:560px;margin:auto;background:#fff;border:2px solid ${INK};border-radius:18px;padding:26px">
<p style="margin:0;font-weight:bold">${NAME}</p>
<h1 style="font-size:25px;line-height:1.2;margin:14px 0 4px">${safe(title)}</h1><p style="margin:0;color:#55567a">${safe(under)}</p>
<p style="font-size:54px;line-height:1;font-weight:bold;margin:20px 0 0">${score}<span style="font-size:20px"> / 100</span></p>
${body}
<p style="margin:28px 0 8px"><a href="${SITE}${path}" style="display:inline-block;background:#3346d3;color:#fff;font-weight:bold;text-decoration:none;border-radius:10px;padding:13px 22px">Open the full report</a></p>
<p style="color:#55567a;font-size:14px;margin:18px 0 0">You asked for this email from your score report. Please don't reply, nobody reads this inbox.</p></div></div>`;
}

const day = (date: Date) => date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/New_York" });
const parts = (t: ReturnType<typeof summary>) => [["Found the line", `${t.line}%`], ["Named the misconception", `${t.misconception}%`], ...(t.feedback === null ? [] : [["Feedback quality", `${t.feedback}%`]])] as [string, string][];

/** One session: every student, what the teacher wrote and the coach's tip. */
export function sessionEmail(teacher: string, results: Result[], at: Date, id: string): Email {
  const course = getCourse(results[0].question.courseId)!;
  const total = summary(results);
  const students = results.map(({ attempt: a, question: q }) => ({
    name: q.studentName, score: scoreOf(a), idea: q.misconception ?? "No mistake", solved: Boolean(a.lineCorrect && a.misconceptionCorrect),
    right: q.correction, wrote: a.feedback ?? "", tip: a.coaching?.tip ?? "",
  }));
  const html = page(`${course.name}: session report`, `${teacher}, ${day(at)}`, total.score,
    table("How it went", parts(total).map(([l, v]) => row(l, "", v))) +
    `<h2 style="font-size:19px;margin:28px 0 8px">Each student</h2>` +
    students.map((s) => `<div style="border:2px solid ${INK};border-radius:12px;padding:14px 16px;margin:0 0 12px"><b>${safe(s.name)}</b>, ${s.score} of 100<br><span style="color:#55567a">${s.solved ? "Solved" : "Worth another look"}: ${safe(s.idea)}</span>${s.right ? `<p style="margin:10px 0 0"><b>What's right:</b> ${safe(s.right)}</p>` : ""}${s.wrote ? `<p style="margin:10px 0 0"><b>You wrote:</b> ${safe(s.wrote)}</p>` : ""}${s.tip ? `<p style="margin:10px 0 0;background:#fff0a8;border-radius:8px;padding:8px 12px"><b>Next time:</b> ${safe(s.tip)}</p>` : ""}</div>`).join(""),
    `/report/${id}`);
  const text = [
    `${course.name}: session report`, `${teacher}, ${day(at)}`, "", `Score: ${total.score} of 100`, ...parts(total).map(([l, v]) => `${l}: ${v}`), "",
    ...students.flatMap((s) => [`${s.name}, ${s.score} of 100`, `${s.solved ? "Solved" : "Worth another look"}: ${s.idea}`, ...(s.right ? [`What's right: ${s.right}`] : []), ...(s.wrote ? [`You wrote: ${s.wrote}`] : []), ...(s.tip ? [`Next time: ${s.tip}`] : []), ""]),
    `Full report: ${SITE}/report/${id}`,
  ].join("\n");
  return { subject: `Your ${course.name} report: ${total.score} of 100`, text, html };
}

/** Everything so far: units to work on, strongest units and misconceptions to review. */
export function overallEmail(teacher: string, results: Result[]): Email {
  const total = summary(results);
  const units = byUnit(results);
  const [weak, strong] = [units.slice(0, 4), units.slice(4).reverse().slice(0, 4)];
  const missed = missedMisconceptions(results).slice(0, 6).map((m) => ({ label: m.label, value: `missed ${m.missed} of ${m.seen}` }));
  const helped = `${results.length} ${results.length === 1 ? "student" : "students"} helped`;
  const first = strong.length ? "Work on these" : "Score by unit";
  const html = page(`${teacher.split(" ")[0]}'s score report`, `${helped}, ${day(new Date())}`, total.score,
    table("How it's going", parts(total).map(([l, v]) => row(l, "", v))) +
    table(first, weak.map((u) => row(u.label, u.detail, String(u.value)))) +
    table("Strongest", strong.map((u) => row(u.label, u.detail, String(u.value)))) +
    table("Misconceptions to review", missed.map((m) => row(m.label, "", m.value))),
    "/dashboard");
  const list = (title: string, rows: string[]) => (rows.length ? ["", title, ...rows] : []);
  const text = [
    `${teacher.split(" ")[0]}'s score report`, `${helped}, ${day(new Date())}`, "", `Average score: ${total.score} of 100`, ...parts(total).map(([l, v]) => `${l}: ${v}`),
    ...list(first, weak.map((u) => `${u.detail}, ${u.label}: ${u.value}`)), ...list("Strongest", strong.map((u) => `${u.detail}, ${u.label}: ${u.value}`)),
    ...list("Misconceptions to review", missed.map((m) => `${m.label} (${m.value})`)), "", `Full report: ${SITE}/dashboard`,
  ].join("\n");
  return { subject: `Your score report: ${total.score} of 100`, text, html };
}
