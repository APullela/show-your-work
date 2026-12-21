"use client";
import { flyPlane } from "@/lib/fly-plane";
import { clearDraft, readDraft, saveDraft } from "@/lib/draft";
import { glide } from "@/lib/glide";
import { mathText } from "@/lib/math-text";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { post } from "@/lib/client";
import { reactionOf } from "@/lib/class-react";
import { listNames } from "@/lib/names";
import { MAX_RETRIES, type ClassResult, type Coaching, type PublicClass, type Retry } from "@/lib/types";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { CoachingCard, Tick } from "./coaching-card";
import { Confetti } from "./confetti";
import { MicButton } from "./mic-button";
import { AnotherClass } from "./new-class";
import { TryAgain } from "./try-again";

type Step = "sort" | "name" | "feedback" | "result";

/** Five answers to one question. The sixth tile always holds the next thing to do. */
export function ClassRoom({ question, isGuest }: { question: PublicClass; isGuest: boolean }) {
  const [step, setStep] = useState<Step>("sort");
  const [picked, setPicked] = useState<number[]>([]);
  const [misconception, setMisconception] = useState("");
  const [feedback, setFeedback] = useState("");
  const [result, setResult] = useState<ClassResult | null>(null);
  const [coaching, setCoaching] = useState<Coaching | null>(null);
  const [retry, setRetry] = useState<Retry | null>(null);
  const [tries, setTries] = useState(0);
  const [coachError, setCoachError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  const nameOf = (i: number) => question.students[i].name;
  const inGroup = (i: number) => result?.issues[i] === "group";
  const group = result ? question.students.map((_, i) => i).filter(inGroup) : picked;
  // Once the answer is in, the students who belong together move next to each other.
  const order = question.students.map((_, i) => i).sort((a, b) => (result ? Number(inGroup(b)) - Number(inGroup(a)) : 0) || a - b);

  useEffect(() => {
    void (async () => {
      const draft = readDraft<{ picked: number[]; misconception: string; feedback: string }>(question.id);
      if (!draft) return;
      setPicked(draft.picked);
      setMisconception(draft.misconception);
      setFeedback(draft.feedback);
      setStep("feedback");
    })();
  }, [question.id]);

  useEffect(() => {
    if (step === "feedback" && feedback) saveDraft(question.id, { picked, misconception, feedback });
  }, [question.id, step, picked, misconception, feedback]);

  function go(next: Step) {
    setStep(next);
    setError("");
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      if (next === "result") window.scrollTo({ top: 0, behavior: glide() });
      else if (window.innerWidth < 1024) panel.current?.scrollIntoView({ behavior: glide(), block: "start" });
    });
  }

  async function coach(attemptId: string) {
    setCoachError("");
    try {
      setCoaching(await post<Coaching>(`/api/class/${attemptId}/coach`));
    } catch (e) {
      setCoachError((e as Error).message);
    }
  }

  async function submit() {
    const send = panel.current?.querySelector("button[type=submit], form .btn");
    for (const i of picked) flyPlane(send, document.querySelector(`[data-student="${i}"] svg`));
    setBusy(true);
    setError("");
    try {
      const answer = await post<ClassResult>("/api/class", { setId: question.id, picked, misconception, feedback });
      clearDraft();
      setResult(answer);
      go("result");
      if (answer.aiEnabled) void coach(answer.attemptId);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const solved = result?.sorted === 5 && result.misconceptionCorrect;
  return (
    <>
      <p className="font-bold">{question.context}{question.byAi && <span className="ml-3 inline-block rounded-full bg-white px-3 text-base shadow-sm">Written by AI</span>}</p>
      <h1 className="max-w-3xl pt-2 pb-7 text-3xl font-bold sm:text-4xl">{mathText(question.prompt)}</h1>
      <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)] lg:grid-rows-[auto_auto_1fr]">
        {order.map((i) => {
          const on = picked.includes(i);
          const issue = result?.issues[i];
          const missed = result && inGroup(i) !== on;
          const reaction = result && coaching ? reactionOf({ inGroup: inGroup(i), gotMessage: on, isRight: issue === null, place: group.indexOf(i), coaching }) : null;
          return (
            <motion.div key={i} layout className="min-w-0" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
              <button
                type="button"
                aria-pressed={on}
                disabled={step !== "sort"}
                onClick={() => setPicked((all) => (all.includes(i) ? all.filter((x) => x !== i) : [...all, i]))}
                className={`relative flex w-full flex-col gap-3 rounded-2xl border-2 border-ink p-5 text-left transition-[background-color,box-shadow,transform] duration-200 disabled:cursor-default ${(result ? inGroup(i) : on) ? "bg-mark shadow-[0_0_0_4px_var(--color-desk)]" : "bg-white"} ${step === "sort" ? "hover:-translate-y-0.5 hover:shadow-lg" : ""}`}
              >
                {/* Papers that share a mistake get clipped together */}
                {on && <svg viewBox="0 0 24 60" className="clip-on pointer-events-none absolute -top-5 right-16 h-15 w-6" fill="none" stroke="#3346d3" strokeWidth="3.4" strokeLinecap="round" aria-hidden><path d="M8 18V8a4 4 0 0 1 8 0v38a7 7 0 0 1-14 0V14" /></svg>}
                <span className="flex w-full items-center gap-3">
                  <span data-student={i} className="rounded-full border-2 border-white"><Avatar name={nameOf(i)} size={44} mood={reaction?.mood ?? (result ? (issue === null ? "happy" : "confused") : "neutral")} /></span>
                  <b className="grow text-lg">{nameOf(i)}</b>
                  <span className={`grid size-8 place-items-center rounded-full border-2 border-ink ${on ? "bg-ink text-white" : "bg-white"} ${result ? "hidden" : ""}`} aria-hidden>
                    {on && <svg viewBox="0 0 24 24" width="17" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l5 5L19 7" /></svg>}
                  </span>
                </span>
                <span className={`${question.isCode ? "hand-code text-[0.86rem]" : "hand-neat text-[1.4rem]"} block w-full leading-snug wrap-anywhere`}>
                  {question.students[i].lines.map((line, n) => <span key={n} className="block border-b-2 border-rule py-1.5">{mathText(line)}</span>)}
                </span>
                {result && (
                  <span className={`block w-full rounded-lg px-3 py-2 text-base font-bold ${issue === null ? "bg-goodwash" : issue === "group" ? "bg-desk" : "bg-wash"}`}>
                    {issue === null ? "This work is right" : issue === "group" ? "Shares the misunderstanding" : issue}
                    {missed && <span className="block font-normal">{on ? "You put them in the group" : "You left them out"}</span>}
                  </span>
                )}
                {reaction && (
                  <motion.span key={reaction.text} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 24, delay: 0.5 + order.indexOf(i) * 0.35 }} className="block w-fit origin-top-left rounded-2xl rounded-tl-sm border-2 border-ink bg-white px-3.5 py-2 leading-snug">
                    <span className="sr-only">{nameOf(i)} says: </span>{reaction.text}
                  </motion.span>
                )}
              </button>
            </motion.div>
          );
        })}

        <motion.div layout="position" className={`lg:col-start-3 lg:row-span-3 lg:row-start-1 ${result ? "sm:col-span-2 lg:col-span-1 max-lg:order-first" : `lg:sticky lg:top-28 ${step === "sort" ? "max-lg:sticky max-lg:bottom-3 max-lg:z-10" : ""}`}`}>
          <div ref={panel} tabIndex={-1} aria-live="polite" className="scroll-mt-26 low:scroll-mt-3 pop-card bg-white outline-none">
            {step === "sort" && (
              <>
                <h2 className="text-2xl font-bold">Who has the same wrong idea?</h2>
                <p className="pt-2 text-soft max-sm:hidden">Pick every student who shares it. Others may be right, or wrong for their own reason.</p>
                <button className="btn mt-4 w-full" disabled={picked.length < 2} onClick={() => go("name")}>{picked.length < 2 ? "Pick at least 2" : `Group these ${picked.length}`}</button>
              </>
            )}
            {step === "name" && (
              <>
                <h2 className="text-2xl font-bold">What do {listNames([...picked].sort().map(nameOf))} misunderstand?</h2>
                <ul className="space-y-2 pt-4">
                  {question.options.map((o) => (
                    <li key={o}><button onClick={() => { setMisconception(o); go("feedback"); }} className="min-h-12 w-full rounded-xl border-2 border-ink px-4 py-2.5 text-left leading-snug transition-colors hover:bg-mark">{o}</button></li>
                  ))}
                </ul>
                <button className="link mt-4" onClick={() => go("sort")}>Change the group</button>
              </>
            )}
            {step === "feedback" && (
              <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
                <p className="text-soft"><b>{misconception}</b> <button type="button" className="link ml-1" disabled={busy} onClick={() => go("name")}>Change</button></p>
                <label htmlFor="message" className="block pt-3 font-display text-2xl leading-tight font-bold">What would you say to this group?</label>
                <textarea id="message" autoFocus value={feedback} onChange={(e) => setFeedback(e.target.value)} disabled={busy} rows={5} maxLength={1500} placeholder="One message that helps all of them" className="field ruled mt-4 resize-y text-lg" />
                <div className="flex flex-wrap gap-3 pt-3"><MicButton value={feedback} disabled={busy} onChange={setFeedback} /><BusyButton busy={busy} disabled={feedback.trim().length < 5} className="grow">Send to the group</BusyButton></div>
                {error && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
              </form>
            )}
            {step === "result" && result && (
              <div className="space-y-6">
                <div className="relative">
                  {solved && <Confetti />}
                  <h2 className="text-3xl font-bold">{solved ? "You read the whole class!" : result.sorted === 5 ? "You found the group" : result.misconceptionCorrect ? "You named the right idea" : "This class was tricky"}</h2>
                  <ul className="space-y-2 pt-4">
                    <li className="flex gap-3"><Tick ok={result.sorted === 5} /><b>{listNames(group.map(nameOf))} belong together.</b></li>
                    <li className="flex gap-3"><Tick ok={result.misconceptionCorrect} /><b>{result.misconception}.</b></li>
                  </ul>
                  <p className="pt-3">{result.explanation}</p>
                  <p className="mt-3 rounded-xl bg-wash px-4 py-3"><b>What&apos;s right:</b> {result.correction}</p>
                </div>
                {result.aiEnabled && (
                  <div>
                    <h3 className="pb-3 text-xl font-bold">Your message</h3>
                    {coaching ? (
                      <div key={tries}>
                        <CoachingCard coaching={retry?.coaching ?? coaching} clean={false} before={retry?.before} />
                        {tries < MAX_RETRIES && Object.values(coaching.rubric).some((r) => !r.met) && (
                          <TryAgain url={`/api/class/${result.attemptId}/retry`} what="message" name="the group" feedback={feedback} tries={tries} onDone={(next, text) => {
                            setRetry(next);
                            setTries(tries + 1);
                            if (next.improved) { setCoaching(next.coaching); setFeedback(text); }
                          }} />
                        )}
                      </div>
                    )
                      : coachError ? <p role="alert" className="rounded-lg bg-penwash px-4 py-3">{coachError} <button className="link" onClick={() => coach(result.attemptId)}>Try again</button></p>
                      : <div className="space-y-3" role="status" aria-label="Reading your message">{[90, 75, 82, 60].map((w) => <div key={w} className="flex items-center gap-3"><div className="skeleton size-7 rounded-full" /><div className="skeleton h-4" style={{ width: `${w}%` }} /></div>)}</div>}
                  </div>
                )}
                <AnotherClass courseId={question.courseId} courseName={question.courseName} />
                <p className="text-center"><Link href="/class" className="link">Choose another course</Link></p>
                {isGuest && <p className="text-center text-base text-soft">This is only saved if you <Link href="/login?save=1" className="link">create a free account</Link></p>}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}
