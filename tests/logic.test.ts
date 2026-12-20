import assert from "node:assert/strict";
import test from "node:test";
import { isAdmin, mayUse } from "../src/lib/access";
import { level, missRate, pick, weightOf, type Candidate, type Past } from "../src/lib/adaptive";
import { courses, getCourse, getMisconceptions, getUnit } from "../src/lib/courses";
import { plain } from "../src/lib/plain";
import { quickCoach, quickReply, sendsToWrongLine } from "../src/lib/quick-coach";
import { recheck } from "../src/lib/recheck";
import { streak, newBadges, growth, feedbackHabits, minutesOf, timeText, workOn } from "../src/lib/report";
import { classScoreOf, scoreOf } from "../src/lib/score";
import { mistakes, shuffle } from "../src/lib/weak-spots";
import { notebook } from "../src/lib/notebook";
import { reactionOf } from "../src/lib/class-react";
import { crowd, dayAround, studentOfTheDay } from "../src/lib/today";
import { overallEmail, sessionEmail } from "../src/lib/report-email";
import type { Result } from "../src/lib/practice";
import { askJordan } from "../src/lib/jordan";
import { sampleResults } from "../src/lib/sample-report";
import { isPolite } from "../src/lib/polite";
import { safeNext } from "../src/lib/next-page";
import { mathText } from "../src/lib/math-text";
import { deal, SUBJECTS } from "../src/lib/warm-up";
import { outcomeOf } from "../src/lib/later";
import weekLater from "../data/week-later.json";
import classSets from "../data/class-sets.json";
import { agreed, classKey } from "../src/lib/class-key";
import seeds from "../data/seed-questions.json";

const past = (unitNumber: number, misconception: string, ok: boolean): Past => ({ unitNumber, misconception, lineCorrect: ok, misconceptionCorrect: ok });
const c = (id: string, misconception: string, difficulty = 1, unitNumber = 1): Candidate => ({ id, misconception, difficulty, unitNumber });

test("difficulty rises with correct answers and stays between 1 and 4", () => {
  assert.equal(level([]), 1);
  assert.equal(level(Array(20).fill(past(1, "a", true))), 4);
  assert.equal(level(Array(20).fill(past(1, "a", false))), 1);
});

test("missed misconceptions are weighted above ones the teacher knows", () => {
  const history = [past(1, "weak", false), past(1, "weak", false), past(1, "known", true), past(1, "known", true)];
  assert.ok(missRate([past(1, "x", false)]) > 0.5);
  assert.ok(weightOf(c("1", "weak"), history) > 2 * weightOf(c("2", "known"), history));
  assert.ok(weightOf(c("1", "weak"), history, true) < weightOf(c("2", "known"), history, true));
});

test("weak spots are picked more often in practice", () => {
  const history = [past(1, "weak", false), past(1, "weak", false), past(1, "known", true), past(1, "known", true), past(1, "known", true)];
  let weak = 0;
  for (let i = 0; i < 2000; i++) if (pick([c("w", "weak"), c("k", "known")], history)!.id === "w") weak++;
  assert.ok(weak > 1200, `weak picked ${weak} of 2000`);
  assert.equal(pick([], history), undefined);
});

test("scores add up with and without coaching", () => {
  assert.equal(scoreOf({ lineCorrect: true, misconceptionCorrect: true, feedbackScore: 4 }), 100);
  assert.equal(scoreOf({ lineCorrect: true, misconceptionCorrect: true, feedbackScore: null }), 100);
  assert.equal(scoreOf({ lineCorrect: true, misconceptionCorrect: false, feedbackScore: 2 }), 50);
  assert.equal(scoreOf({ lineCorrect: false, misconceptionCorrect: false, feedbackScore: 0 }), 0);
});

test("streaks count days in a row", () => {
  const now = new Date("2026-12-19T12:00:00Z");
  const ago = (n: number) => new Date(now.getTime() - n * 86_400_000);
  assert.equal(streak([ago(0), ago(1), ago(2), ago(4)], now), 3);
  assert.equal(streak([ago(1)], now), 1);
  assert.equal(streak([ago(3)], now), 0);
  // 8 PM in New York still counts as the same day as that morning.
  assert.equal(streak([new Date("2026-12-20T01:00:00Z"), new Date("2026-12-19T14:00:00Z")], new Date("2026-12-20T01:30:00Z")), 1);
});

test("every course has starter questions in units that exist", () => {
  // A round is 5 students, and guests only get the starters.
  for (const c of courses) assert.ok(seeds.filter((q) => q.courseId === c.id).length >= 5, c.id);
  for (const q of seeds) assert.ok(getUnit(getCourse(q.courseId)!, q.unitNumber), q.id);
  assert.equal(new Set(seeds.map((q) => q.id)).size, seeds.length);
  for (const c of courses) for (const u of c.units) assert.ok(new Set(getMisconceptions(c.id, u.number)).size >= 5, `${c.id} ${u.number}`);
});

test("every starter question has a usable answer key", () => {
  for (const q of seeds) {
    if (q.wrongLine === null) assert.equal(q.misconception, null);
    else {
      assert.ok(q.wrongLine >= 0 && q.wrongLine < q.lines.length, q.id);
      assert.ok(q.options.includes(q.misconception!), q.id);
      assert.ok(q.correction, q.id);
    }
  }
});

test("a question is dropped only when two checks agree, and never takes longer than the limit", async () => {
  const soon = () => Date.now() + 400;
  const says = (...answers: boolean[]) => async (n: 0 | 1) => answers[n];
  assert.equal(await recheck(says(true), soon()), "ok");
  assert.equal(await recheck(says(false, true), soon()), "ok");
  assert.equal(await recheck(says(false, false), soon()), "bad");
  assert.equal(await recheck(async () => { throw new Error("busy"); }, soon()), "no answer");
  const firstBusy = (second: boolean) => async (opinion: 0 | 1) => { if (opinion === 0) throw new Error("busy"); return second; };
  assert.equal(await recheck(firstBusy(true), soon()), "ok");
  assert.equal(await recheck(firstBusy(false), soon()), "unsure");
  const started = Date.now();
  const slow = () => new Promise<boolean>((done) => setTimeout(() => done(false), 1500));
  assert.equal(await recheck(slow, soon()), "no answer");
  assert.ok(Date.now() - started < 600);
});

test("student text has no em dashes, and math keeps its minus signs", () => {
  assert.equal(plain("I think I see it now\u2014the y changes"), "I think I see it now, the y changes");
  assert.equal(plain("Wait \u2013 that's wrong"), "Wait, that's wrong");
  assert.equal(plain("24.5 N \u2013 20 N = 4.5 N"), "24.5 N \u2212 20 N = 4.5 N".replace("N \u2212", "N \u2212"));
  assert.equal(plain("from 1200\u20131450"), "from 1200-1450");
  assert.equal(plain("the derivative of `x^2` is **2x**"), "the derivative of x^2 is 2x");
  assert.equal(plain("    indented"), "    indented");
});

test("every class set has a fair answer key", () => {
  for (const s of classSets) {
    const group = s.students.filter((x) => x.issue === "group");
    assert.equal(s.students.length, 5, s.id);
    assert.ok(group.length === 2 || group.length === 3, s.id);
    assert.ok(s.students.some((x) => x.issue === null), `${s.id}: someone is right`);
    assert.ok(group.every((x) => x.lines[s.wrongLine]), `${s.id}: the mistake is on the same line for the group`);
    assert.equal(new Set(s.options).size, 5, s.id);
    assert.ok(s.options.includes(s.misconception), s.id);
  }
});

test("Jordan on the front page reacts to a visitor's own words", () => {
  const mood = (t: string) => askJordan(t).mood;
  assert.equal(mood("Nice work on the power! What happens to the inside when x changes?"), "happy");
  assert.equal(mood("Great start. Look at line 3 again. What did you do with the inside?"), "happy");
  assert.equal(mood("Look at line 3 again. What about the inside?"), "happy");
  assert.equal(mood("You forgot to multiply by 6x"), "neutral");
  assert.equal(mood("Good job! The answer is 30x(3x² + 1)⁴"), "neutral");
  for (const t of ["this is wrong", "asdf", "Good try! Check your work.", "Are you sure?"]) assert.equal(mood(t), "confused", t);
  assert.deepEqual(askJordan("Nice job on the power. What does the inside do when x changes?").met, [true, true, true, true]);
});

test("an idea sticks only when the teacher guided the student to it", () => {
  const coaching = (...met: boolean[]) => ({ tip: "", rubric: { withholdsAnswer: { met: met[0], why: "" }, pointsToStep: { met: met[1], why: "" }, asksQuestion: { met: met[2], why: "" }, encouraging: { met: met[3], why: "" } } });
  assert.equal(outcomeOf(coaching(true, true, true, true), []), "stuck");
  assert.equal(outcomeOf(coaching(false, true, true, true), []), "told");
  assert.equal(outcomeOf(coaching(true, false, false, true), []), "lost");
  // Talking it through afterwards can still get there.
  assert.equal(outcomeOf(coaching(true, false, false, true), [{ from: "teacher", text: "Look at line 2" }, { from: "student", text: "Oh!", understood: true }]), "stuck");
});

test("every ready-made student with a mistake has a question for a week later", () => {
  const later = weekLater as Record<string, { prompt: string; lines: string[]; right: string; wrong: string }>;
  for (const q of seeds) {
    if (q.wrongLine === null) continue;
    const next = later[q.id];
    assert.ok(next?.lines.length, q.id);
    assert.notEqual(next.prompt, q.prompt, q.id);
    assert.notEqual(next.right, next.wrong, q.id);
  }
});

test("feedback habits count only work with a mistake, and tip the weakest goal", () => {
  const one = (wrongLine: number | null, asks: boolean) => ({ question: { wrongLine }, attempt: { coaching: { tip: "", rubric: { withholdsAnswer: { met: true, why: "" }, pointsToStep: { met: true, why: "" }, asksQuestion: { met: asks, why: "" }, encouraging: { met: true, why: "" } } } } });
  const h = feedbackHabits([one(1, true), one(2, false), one(0, false), one(3, false), one(null, true)])!;
  assert.equal(h.count, 4);
  assert.equal(h.rows[2].value, 25);
  assert.match(h.tip!, /question/);
  assert.equal(feedbackHabits([one(1, true), one(1, true)]), null);
  assert.equal(feedbackHabits([one(1, true), one(1, true), one(0, true)])!.tip, null);
});

test("time practiced is capped for each student", () => {
  const of = (...mins: (number | null)[]) => minutesOf(mins.map((m) => ({ attempt: { createdAt: new Date(0), submittedAt: m === null ? null : new Date(m * 60_000) } })));
  assert.equal(of(3, 4), 7);
  assert.equal(of(3, 900), 13);
  assert.equal(of(0.1), 1);
  assert.equal(of(null), 0);
  assert.deepEqual([timeText(5), timeText(60), timeText(80)], ["5 min", "1 h", "1 h 20 min"]);
});

test("the sample report has a student for every entry and shows progress", () => {
  const rows = sampleResults(new Date("2026-12-19T20:00:00Z"));
  for (const r of rows) assert.ok(r.question?.id && r.attempt.submittedAt! <= new Date("2026-12-19T20:00:00Z"));
  assert.ok(growth(rows)!.rows.every((g) => g.now > g.then));
});

test("a unit at 100 is never one to work on", () => {
  const of = (...v: number[]) => workOn(v.map((value) => ({ value })));
  assert.deepEqual(of(65, 70, 100, 100, 100).first.map((u) => u.value), [65, 70]);
  assert.equal(of(65, 70).split, false);
  assert.equal(of(100, 100, 100, 100, 100).split, false);
  assert.deepEqual(of(10, 20, 30, 40, 50, 90).strong.map((u) => u.value), [90, 50]);
});

test("rude words stay off the big screen, and normal feedback gets through", () => {
  for (const t of ["Nice start, you idiot. Look at line 2?", "Good sh1t on line 1!", "f.u.c.k line 2", "Great! See www.x.com", "This is dumb"]) assert.equal(isPolite(t), false, t);
  for (const t of ["Nice start! What class of number is on line 2?", "Great work. Can you assess line 3 again?", "Is 1/2 + 1/3 more than 2/5? Check line 1!", "What did Dickens mean in line 2?", "What does the Titanic passage say?", "Good try. Look at x = 4 - 5 again.", "Is a 5 in the tens place 50 or 5?"]) assert.equal(isPolite(t), true, t);
});

test("warm-up cards always include the right answer, and nobody comes back early", () => {
  for (const subject of ["all", ...SUBJECTS]) {
    const cards = deal(subject, 40);
    assert.ok(cards.length >= 10, subject);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
    assert.equal(new Set(cards.slice(0, 8).map((c) => c.id.replace(/-later$/, ""))).size, 8, subject);
    for (const c of cards) assert.ok(c.options.includes(c.answer) && new Set(c.options).size === 3, c.id);
  }
});

test("report emails escape what people wrote and show the score", () => {
  const q = seeds.find((s) => s.studentName === "Kai")!;
  const result = { question: q, practice: {}, attempt: { lineCorrect: true, misconceptionCorrect: false, feedbackScore: 2, feedback: "<img src=x onerror=alert(1)>", coaching: null, hintUsed: false } } as unknown as Result;
  const one = sessionEmail("Sam <b>Rivera</b>", [result], new Date("2026-12-19T18:00:00Z"), "abc");
  const all = overallEmail("<i>Sam", [result]);
  for (const e of [one, all]) assert.ok(!/<img|<b>Rivera|<i>/.test(e.html) && e.subject.includes("of 100"));
  assert.ok(one.html.includes("&#60;img") && one.text.includes("December 19, 2026") && one.html.includes("/report/abc"));
  assert.ok(all.html.includes("Misconceptions to review"));
});

test("every course has a whole class ready", () => {
  for (const c of courses) assert.ok(classSets.some((s) => s.courseId === c.id), c.id);
  for (const s of classSets) assert.ok(getUnit(getCourse(s.courseId)!, s.unitNumber), s.id);
});

test("class scores use the same weights", () => {
  assert.equal(classScoreOf({ sorted: 5, misconceptionCorrect: true, feedbackScore: 4 }), 100);
  assert.equal(classScoreOf({ sorted: 5, misconceptionCorrect: true, feedbackScore: null }), 100);
  assert.equal(classScoreOf({ sorted: 0, misconceptionCorrect: false, feedbackScore: 0 }), 0);
  assert.equal(classScoreOf({ sorted: 3, misconceptionCorrect: false, feedbackScore: 2 }), 36);
});

test("the backup coach reads feedback sensibly without AI", () => {
  const work = { lines: ["I plug in x = 3 first.", "Top and bottom are both 0.", "0/0 means the limit does not exist.", "Answer: does not exist."], wrongLine: 2, correction: "0/0 means I need to simplify: x + 3 \u2192 6.", studentName: "Maya", personality: "rushed" as const };
  const met = (feedback: string, w: object = {}) => { const { rubric: r } = quickCoach({ ...work, ...w, feedback }); return [r.withholdsAnswer.met, r.pointsToStep.met, r.asksQuestion.met, r.encouraging.met]; };
  for (const bad of ["Not good. Is line 2 right?", "Good try, but this is dumb. Line 2?", "That isn't right. Line 2?"]) assert.equal(met(bad)[3], false, bad);
  for (const kind of ["Line 1 is right. How did you get line 2?", "Good start! Line 2?", "You're not far off, nice setup. Line 2?"]) assert.equal(met(kind)[3], true, kind);
  assert.deepEqual(met("Nice start. Look at line 3. What else could 0/0 mean?"), [true, true, true, true]);
  assert.deepEqual(met("Fix this."), [true, false, false, false]);
  assert.deepEqual(met("Good work, but check line 1 again."), [true, false, false, true]);
  assert.deepEqual(met("You need to simplify it to get x + 3 and then 6"), [false, false, false, false]);
  assert.deepEqual(met("Great job, no mistakes. How did you pick x = 3 on line 1?", { wrongLine: null, correction: null }), [true, true, true, true]);
  assert.equal(met("There is a mistake here", { wrongLine: null, correction: null })[0], false);
  assert.equal(quickReply({ ...work, feedback: "" }, true).understood, true);
  assert.equal(quickReply({ ...work, feedback: "" }, false).understood, false);
});

test("missed ideas stay open until the latest try solves them", () => {
  const r = (id: string, misconception: string | null, ok: boolean, unitNumber = 1) => ({
    attempt: { lineCorrect: ok, misconceptionCorrect: ok },
    question: { id, courseId: "ap-biology", unitNumber, misconception },
  });
  const list = mistakes([r("1", "a", false), r("2", "b", true), r("3", "a", true), r("4", "c", false), r("5", null, false), r("6", "b", false)]);
  assert.deepEqual(list.map((m) => [m.misconception, m.fixed, m.missed]), [["b", false, 1], ["c", false, 1], ["a", true, 1]]);
  // Missing it again opens it again, and the same words in another unit are a separate idea.
  assert.equal(mistakes([r("1", "a", false), r("2", "a", true), r("3", "a", false)])[0].fixed, false);
  assert.equal(mistakes([r("1", "a", false), r("2", "a", true, 2)])[0].fixed, false);
  assert.deepEqual(mistakes([r("1", "a", false)], new Set(["1"])), []);
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test("guests only get starter questions", () => {
  assert.equal(mayUse({ source: "seed" }, true), true);
  assert.equal(mayUse({ source: "ai" }, true), false);
  assert.equal(mayUse({ source: "ai" }, false), true);
});

test("only a confirmed email on the list is an admin", () => {
  const who = { email: "Boss@Example.com", isGuest: false, confirmed: true };
  assert.equal(isAdmin(who, "other@example.com, boss@example.com"), true);
  assert.equal(isAdmin({ ...who, confirmed: false }, "boss@example.com"), false);
  assert.equal(isAdmin({ ...who, isGuest: true }, "boss@example.com"), false);
  assert.equal(isAdmin({ ...who, email: "boss@example.co" }, "boss@example.com"), false);
  for (const list of [undefined, "", " , "]) assert.equal(isAdmin({ ...who, email: "" }, list), false);
});

test("an AI class needs a complete answer key, and a checker who agrees with it", () => {
  const names = ["A", "B", "C", "D", "E"];
  const kinds = ["shared", "right", "own", "shared", "right"] as const;
  const written = {
    prompt: "Why?", misconception: "Thinks X", options: ["Thinks X", "Thinks Y", "Thinks Z", "Thinks W"], explanation: "A and D share it.", correction: "Y",
    students: kinds.map((kind, i) => ({ name: names[i], lines: ["One.", `Two ${i}.`, "Three."], kind, wrongLine: kind === "right" ? null : 2, ownMistake: kind === "own" ? "Thinks Q" : null })),
  };
  const key = classKey(written, names)!;
  assert.equal(key.wrongLine, 1);
  assert.deepEqual(key.students.map((s) => s.issue), ["group", null, "Thinks Q", "group", null]);
  assert.equal(classKey({ ...written, misconception: "Thinks V" }, names), null);
  assert.equal(classKey({ ...written, students: written.students.map((s) => ({ ...s, kind: "shared" as const })) }, names), null);

  const found = { students: key.students.map((s) => ({ name: s.name, correct: s.issue === null, belief: s.issue === "group" ? "Thinks X" : s.issue ? "other" : "none" })) };
  const change = (name: string, to: object) => ({ students: found.students.map((s) => (s.name === name ? { ...s, ...to } : s)) });
  assert.deepEqual(agreed(key, found), key);
  // Another choice that fits part of the group comes off the list.
  assert.deepEqual(agreed(key, change("A", { belief: "Thinks Y" }))!.options, ["Thinks X", "Thinks Z", "Thinks W"]);
  // The other mistake looks like the shared one, a right answer looks wrong, or nobody in the group fits: not fair to a teacher.
  assert.ok(!agreed(key, change("C", { belief: "Thinks X" })));
  assert.ok(!agreed(key, change("B", { correct: false })));
  assert.ok(!agreed(key, { students: found.students.map((s) => (s.belief === "Thinks X" ? { ...s, belief: "Thinks Y" } : s)) }));
  assert.ok(!agreed(key, change("A", { belief: "other" })));
  // Right work may restate the question like someone else did, but the group can't sound the same.
  const close = ["The deposit adds $1,000 to the bank's reserves.", "The deposit adds a full $1,000 to the bank's reserves."];
  const echo = (a: number, b: number) => ({ ...written, students: written.students.map((s, i) => (i === a || i === b ? { ...s, lines: [close[i === a ? 0 : 1], `Two ${i}.`] } : s)) });
  assert.ok(classKey(echo(0, 1), names));
  assert.equal(classKey(echo(0, 3), names), null);
  assert.ok(!agreed(key, { students: found.students.slice(1) }));
});

test("then and now compares the first students with the latest, without overlap", () => {
  const row = (ok: boolean, difficulty: number) => ({ attempt: { lineCorrect: ok, misconceptionCorrect: false, feedbackScore: null }, question: { courseId: "c", unitNumber: 1, difficulty } }) as unknown as Parameters<typeof growth>[0][number];
  assert.equal(growth(Array(5).fill(row(true, 1))), null);
  const g = growth([row(false, 1), row(false, 1), row(false, 1), row(true, 1), row(true, 2), row(true, 2), row(true, 2)])!;
  assert.deepEqual([g.size, g.harder, g.rows.length, g.rows[0].then, g.rows[0].now, g.rows[1].now], [3, true, 2, 0, 100, 0]);
});

test("what everyone picked stays hidden until enough teachers have answered", () => {
  assert.deepEqual(crowd([1, 1], 3, 1, 1), { total: 2, picks: [] });
  const { total, picks } = crowd([1, 1, 2, null], 3, 1, 2);
  assert.equal(total, 4);
  assert.deepEqual(picks.map((p) => [p.line, p.count, p.right, p.yours]), [[0, 0, false, false], [1, 2, true, false], [2, 1, false, true], [null, 1, false, false]]);
});

test("today's student changes every day and doesn't repeat until everyone has had a turn", () => {
  const all = Array.from({ length: 30 }, (_, i) => ({ id: `q${i}` }));
  const day = (n: number) => studentOfTheDay(all, new Date(1_800_000_000_000 + n * 86_400_000)).id;
  assert.equal(new Set(Array.from({ length: 30 }, (_, n) => day(n))).size, 30);
  assert.equal(day(0), day(30));
  // The day turns at midnight Eastern, which is 5 AM UTC.
  assert.deepEqual(dayAround(new Date("2026-12-20T01:00:00Z")).map((d) => d.toISOString()), ["2026-12-19T05:00:00.000Z", "2026-12-20T05:00:00.000Z"]);
  assert.equal(studentOfTheDay([...all].reverse(), new Date(1_800_000_000_000)).id, day(0));
});

test("the notebook has one page per misconception and never shows unanswered students", () => {
  const row = (id: string, misconception: string | null, day: number | null, score: number, prompt = "Q") =>
    ({ attempt: { id, submittedAt: day === null ? null : new Date(day), feedback: id, feedbackScore: score }, question: { courseId: "c", unitNumber: 1, misconception, wrongLine: misconception ? 1 : null, lines: ["a", "b"], prompt, studentName: "Sam", correction: "c", explanation: "e" } }) as unknown as Parameters<typeof notebook>[0][number];
  const pages = notebook([row("old", "Thinks X", 1, 4), row("new", "Thinks X", 5, 2), row("y", "Thinks Y", 3, 1), row("clean", null, 4, 4), row("waiting", "Thinks Z", null, 0)]);
  assert.deepEqual(pages.map((p) => [p.misconception, p.times, p.feedback, p.lineNumber]), [["Thinks X", 2, "old", 2], ["Thinks Y", 1, "y", 2]]);
  // A whole class shares one page, with everyone in the group on it.
  const set = classSets[0];
  const [first] = notebook([row("old", "Thinks X", 1, 4)], [{ attempt: { id: "k", createdAt: new Date(9), feedback: "hi", feedbackScore: 3 }, set }] as unknown as Parameters<typeof notebook>[1]);
  assert.deepEqual([first.misconception, first.students, first.line], [set.misconception, ["Maya", "Leo", "Zoe"], set.students[0].lines[set.wrongLine]]);
});

test("a session shows only the badges it earned", () => {
  const row = (practiceId: string, time: number, wrongLine: number | null) =>
    ({ attempt: { practiceId, submittedAt: new Date(time), lineCorrect: true, misconceptionCorrect: true, feedbackScore: null }, question: { courseId: "c", unitNumber: 1, wrongLine } }) as unknown as Parameters<typeof newBadges>[0][number];
  const all = [row("a", 1000, 1), row("b", 2000, 1), row("b", 3000, null), row("c", 4000, null)];
  assert.deepEqual(newBadges(all, "a").map((b) => b.id), ["first"]);
  assert.deepEqual(newBadges(all, "b").map((b) => b.id), ["clean"]);
  assert.deepEqual(newBadges(all, "c"), []);
  assert.deepEqual(newBadges(all, "none"), []);
});

test("each student in a class reacts to what really happened", () => {
  const coaching = (withholds: boolean, points: boolean) => ({ rubric: { withholdsAnswer: { met: withholds, why: "" }, pointsToStep: { met: points, why: "" }, asksQuestion: { met: points, why: "" }, encouraging: { met: true, why: "" } }, tip: "" });
  const react = (inGroup: boolean, gotMessage: boolean, isRight: boolean, c = coaching(true, true), place = 0) => reactionOf({ inGroup, gotMessage, isRight, place, coaching: c });
  assert.equal(react(true, true, false)?.mood, "happy");
  assert.equal(react(true, true, false, coaching(false, true))?.mood, "neutral");
  assert.equal(react(true, true, false, { ...coaching(true, false) })?.mood, "confused");
  assert.match(react(true, false, false)!.text, /for me too/);
  assert.match(react(false, true, true)!.text, /was mine wrong/);
  assert.equal(react(false, false, true), null);
  assert.notEqual(react(true, true, false, coaching(true, true), 0)!.text, react(true, true, false, coaching(true, true), 1)!.text);
});

test("signing in only leads to our own pages", () => {
  assert.equal(safeNext("/class/calc-chain"), "/class/calc-chain");
  for (const bad of [undefined, "", "/", "//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "/login", "/api/auth/sign-out", "/a?b=//c"]) assert.equal(safeNext(bad), null);
});

test("short math stays on one line", () => {
  const shown = (text: string) => mathText(text).replaceAll("\u00a0", "_");
  assert.equal(shown("The answer is 30x(3x² + 1)⁴."), "The answer is 30x(3x²_+_1)⁴.");
  assert.equal(shown("So 2 × 3 is 6"), "So 2_×_3 is 6");
  assert.equal(shown("Solve 3(x - 2) + 4 = 10"), "Solve 3(x_-_2) + 4 = 10");
  assert.equal(shown("what does 3x² + 1 do"), "what does 3x²_+_1 do");
  assert.equal(shown("Cells (like skin) divide"), "Cells (like skin) divide");
});

test("feedback that sends the student to the wrong line is caught", () => {
  for (const t of ["Nice start. Look at line 2 again. What do you notice?", "Can you check step 1?", "Go back to line 4"]) assert.equal(sendsToWrongLine(t, 2), true, t);
  for (const t of ["Look at line 3 again.", "Line 1 is great. What happens after that?", "Read line 2, then line 3. Do they agree?", "Look at what happens to the inside.", "Check your work"]) assert.equal(sendsToWrongLine(t, 2), false, t);
});
