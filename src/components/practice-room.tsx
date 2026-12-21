"use client";
import { flyPlane } from "@/lib/fly-plane";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clearDraft, readDraft, saveDraft } from "@/lib/draft";
import { glide } from "@/lib/glide";
import { NEEDS_ACCOUNT } from "@/lib/access";
import { post, PostError } from "@/lib/client";
import { MAX_RETRIES, type AnswerResult, type ChatMessage, type Coaching, type PublicQuestion, type QuestionNote, type Retry, type StudentReply } from "@/lib/types";
import { outcomeOf } from "@/lib/later";
import { speak } from "@/lib/voice";
import { Avatar } from "./avatar";
import { Chat } from "./chat";
import { WeekLater } from "./week-later";
import { CopyResult } from "./copy-result";
import { Confetti } from "./confetti";
import { BusyButton } from "./busy-button";
import { CoachingCard, Tick } from "./coaching-card";
import { CrowdFor } from "./crowd-chart";
import { MicButton } from "./mic-button";
import { FlagButton } from "./flag-button";
import { TryAgain } from "./try-again";
import { Writing } from "./writing";
import { SheetSkeleton, typingIn, WorkSheet } from "./work-sheet";

const NOTES: Record<QuestionNote, string> = {
  new: "Written for you",
  bank: "From the question bank",
  again: "You've met this student before",
  today: "Today's student",
  mine: "Your question",
  sent: "Sent by a colleague",
};

/** Answer choices are lettered like a quiz, and the letter keys pick them. */
const LETTERS = "ABCDEFGH";
/** How crooked each paper in the grading pile sits */
const TILTS = [-4, 3, -2, 5, -3];

/** Ways to begin, offered while the box is empty. None of them says where the mistake is. */
const STARTERS = ["I like how you ", "Walk me through how you ", "What would happen if "];

type Step = "line" | "name" | "feedback" | "result";

export function PracticeRoom({ practiceId, aiEnabled, isGuest, signature = "" }: { practiceId: string; aiEnabled: boolean; isGuest: boolean; /** How the teacher signs a note, like "S.R." */ signature?: string }) {
  const router = useRouter();
  const [question, setQuestion] = useState<PublicQuestion | null>(null);
  const [step, setStep] = useState<Step>("line");
  const [line, setLine] = useState<number | null>(null);
  const [misconception, setMisconception] = useState("");
  const [ownWords, setOwnWords] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [coaching, setCoaching] = useState<Coaching | null>(null);
  const [retry, setRetry] = useState<Retry | null>(null);
  const [tries, setTries] = useState(0);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [coachError, setCoachError] = useState("");
  const [hint, setHint] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsAccount, setNeedsAccount] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  /** They said their feedback out loud, so the student answers out loud too */
  const [spoken, setSpoken] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { question: next } = await post<{ question: PublicQuestion | null }>(`/api/practice/${practiceId}/next`);
      if (!next) return router.replace(`/report/${practiceId}`);
      const draft = readDraft<{ line: number | null; misconception: string; feedback: string }>(next.attemptId);
      setStep(draft ? "feedback" : "line");
      setLine(draft?.line ?? null);
      setMisconception(draft?.misconception ?? "");
      setOwnWords(false);
      setFeedback(draft?.feedback ?? "");
      setSpoken(false);
      setResult(null);
      setCoaching(null);
      setRetry(null);
      setTries(0);
      setChat([]);
      setHint([]);
      setCoachError("");
      setQuestion(next);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setNeedsAccount(e instanceof PostError && e.code === NEEDS_ACCOUNT);
      setError((e as Error).message);
    }
  }, [practiceId, router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => load())();
  }, [load]);

  useEffect(() => {
    if (question && step === "feedback" && feedback) saveDraft(question.attemptId, { line, misconception, feedback });
  }, [question, step, line, misconception, feedback]);

  // On the misconception step, pressing a choice's letter picks it.
  useEffect(() => {
    if (step !== "name" || !question) return;
    const press = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || typingIn(e.target)) return;
      const k = LETTERS.indexOf(e.key.toUpperCase());
      if (e.key.length !== 1 || k < 0 || k >= question.options.length) return;
      e.preventDefault();
      setMisconception(question.options[k]);
      setOwnWords(false);
      go("feedback");
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  function go(next: Step) {
    setStep(next);
    setError("");
    // On small screens the panel sits below the paper, so bring it into view.
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      if (window.innerWidth < 1024) panel.current?.scrollIntoView({ behavior: glide(), block: "start" });
    });
  }

  async function coach(attemptId: string) {
    setCoachError("");
    try {
      setCoaching(await post<Coaching>(`/api/attempts/${attemptId}/coach`));
      await hearBack(attemptId);
    } catch (e) {
      setCoachError((e as Error).message);
    }
  }

  async function hearBack(attemptId: string) {
    const reply = await post<StudentReply>(`/api/attempts/${attemptId}/reply`);
    setChat([{ from: "student", ...reply }]);
    if (spoken && question?.canRead) speak(question.studentName, [reply.text]);
  }

  async function improved(next: Retry, text: string) {
    setRetry(next);
    setTries((n) => n + 1);
    if (!next.improved || !question) return;
    setFeedback(text);
    setCoaching(next.coaching);
    setChat([]);
    try {
      await hearBack(question.attemptId);
    } catch (e) {
      setCoachError((e as Error).message);
    }
  }

  async function getHint() {
    if (!question) return;
    setBusy(true);
    setError("");
    try {
      setHint((await post<{ lines: number[] }>(`/api/attempts/${question.attemptId}/hint`)).lines);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function submit() {
    if (!question) return;
    flyPlane(panel.current?.querySelector("button[type=submit], form .btn"), document.querySelector("article.sheet header svg"));
    setBusy(true);
    setError("");
    try {
      const answer = await post<AnswerResult>(`/api/attempts/${question.attemptId}/submit`, {
        line,
        misconception: line === null ? null : misconception,
        feedback,
      });
      clearDraft();
      setResult(answer);
      go("result");
      if (answer.aiEnabled) void coach(question.attemptId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    if (!question) return;
    if (question.position >= question.total) return router.push(`/report/${practiceId}`);
    setQuestion(null);
    await load();
  }

  if (!question && error && needsAccount) {
    return (
      <div className="mx-auto max-w-lg pop-card bg-white text-center sm:p-10">
        <div className="flex justify-center -space-x-3 pb-5" aria-hidden>
          {["Maya", "Jordan", "Owen"].map((n) => <span key={n} className="rounded-full border-4 border-white"><Avatar name={n} mood="happy" size={64} /></span>)}
        </div>
        <h1 className="text-3xl font-bold">That&apos;s all the starters here</h1>
        <p role="alert" className="pt-4 text-lg">{error}</p>
        <p className="pt-2 text-soft">Your practice so far comes with you.</p>
        <Link href="/login?save=1" className="btn mt-7 w-full text-lg">Create a free account</Link>
        <p className="pt-5"><Link href="/setup" className="link">Choose another course</Link></p>
      </div>
    );
  }
  if (!question) {
    return error ? (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-3xl font-bold">We couldn&apos;t load a question</h1>
        <p role="alert" className="py-4 text-lg">{error}</p>
        <button className="btn" onClick={load}>Try again</button>
        <p className="pt-5"><button className="link" onClick={() => router.push("/setup")}>Choose another course</button></p>
      </div>
    ) : (
      <div className="mx-auto max-w-2xl pt-8"><SheetSkeleton label="A student is finishing their work. New ones can take up to a minute." /></div>
    );
  }

  const name = question.studentName;
  const clean = result?.wrongLine === null;
  const solved = Boolean(result?.lineCorrect && result.misconceptionCorrect);
  const talking = step === "result" && Boolean(result?.aiEnabled) && !(coachError && !chat.length);
  const onward = question.position >= question.total ? (isGuest ? "Finish" : "See my report") : "Next student";
  const latest = chat.findLast((m) => m.from === "student");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="font-bold">{question.context}</p>
          {question.note && <p className="rounded-full bg-white px-3 py-1 shadow-sm text-base font-bold">{NOTES[question.note]}</p>}
        </div>
        {question.total > 1 && <div className="grading-pile" role="img" aria-label={`Question ${question.position} of ${question.total}`}>
          {Array.from({ length: question.total }, (_, i) => {
            const done = i + 1 < question.position;
            return (
              <span key={i} data-now={i + 1 === question.position || undefined} data-done={done || undefined} style={{ "--r": `${TILTS[i % TILTS.length]}deg` } as React.CSSProperties}>
                <svg viewBox="0 0 20 24" aria-hidden>
                  <path d="M5 8h10M5 12h8M5 16h9" className="pile-lines" />
                  {done && <path pathLength={1} d="M4.5 12.5l4.5 4.5 7.5-11" className="pile-tick" />}
                </svg>
              </span>
            );
          })}
        </div>}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12">
        <motion.div key={question.attemptId} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className={`min-w-0 ${step === "result" ? "" : "lg:sticky lg:top-26"}`}>
          <WorkSheet
            {...question}
            mood={latest ? (latest.understood ? "happy" : "confused") : "neutral"}
            selected={line}
            cleared={result ? [] : hint}
            result={result}
            stamp={result ? { text: solved ? (clean ? "All correct" : "Found it!") : "Checked", good: solved } : null}
            ink
            keys
            star={Boolean(coaching && Object.values((retry?.coaching ?? coaching).rubric).every((r) => r.met))}
            note={result && feedback.trim() ? { text: feedback, by: signature } : null}
            onSelect={step === "result" || busy ? undefined : (i) => { setLine(i); go(misconception ? "feedback" : "name"); }}
          />
        </motion.div>

        <div ref={panel} tabIndex={-1} className="min-w-0 scroll-mt-26 low:scroll-mt-3 pop-card bg-white outline-none sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.section key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {step === "line" && (
                <>
                  <h1 className="text-3xl font-bold">Where does {name}&apos;s thinking go wrong?</h1>
                  <p className="pt-3 text-lg text-soft">Pick that line on the paper<span className="hidden pointer-fine:inline">, or press its number</span>. Some students get everything right.</p>
                  <div className="flex flex-wrap items-center gap-3 pt-6">
                    <button className="btn btn-quiet" disabled={busy} onClick={() => { setLine(null); setMisconception(""); go("feedback"); }}>There&apos;s no mistake</button>
                    {!hint.length && <button className="btn btn-quiet" disabled={busy} onClick={getHint}>Give me a hint</button>}
                  </div>
                  {hint.length > 0 && <p className="mt-5 rounded-xl bg-goodwash px-4 py-3"><b>Hint:</b> {hint.length === 1 ? `Line ${hint[0] + 1} is fine.` : `Lines ${hint.slice(0, -1).map((n) => n + 1).join(", ")} and ${hint.at(-1)! + 1} are fine.`} Check the others.</p>}
                  {error && <p role="alert" className="mt-4 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
                </>
              )}

              {step === "name" && line !== null && (
                <>
                  <p className="font-bold text-soft">You picked line {line + 1}</p>
                  <h1 className="pt-1 text-3xl font-bold">What does {name} misunderstand?</h1>
                  <ul className="space-y-2 pt-5">
                    {question.options.map((o, k) => (
                      <li key={o}>
                        <button onClick={() => { setMisconception(o); setOwnWords(false); go("feedback"); }} aria-keyshortcuts={LETTERS[k]} className="flex min-h-13 w-full items-center gap-3 rounded-xl border-2 border-ink py-3 pr-4 pl-3 text-left transition-colors hover:bg-mark">
                          <span className="keycap letter grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink text-sm font-bold" aria-hidden>{LETTERS[k]}</span>{o}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {aiEnabled && (
                    <motion.form layout className="pt-4" onSubmit={(e) => { e.preventDefault(); if (misconception.trim().length > 2) go("feedback"); }}>
                      {ownWords ? (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2">
                          <input autoFocus value={misconception} onChange={(e) => setMisconception(e.target.value)} maxLength={300} aria-label="The misconception in your own words" placeholder="They think that…" className="field" />
                          <button className="btn" disabled={misconception.trim().length < 3}>Next</button>
                        </motion.div>
                      ) : (
                        <button type="button" className="link py-2" onClick={() => { setMisconception(""); setOwnWords(true); }}>Say it in my own words</button>
                      )}
                    </motion.form>
                  )}
                </>
              )}

              {step === "feedback" && (
                <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
                  <p className="text-soft">
                    <b>{line === null ? "No mistake" : `Line ${line + 1}: ${misconception}`}</b>{" "}
                    <button type="button" className="link ml-1" disabled={busy} onClick={() => { setMisconception(""); go(line === null ? "line" : "name"); }}>Change</button>
                  </p>
                  <label htmlFor="feedback"><h1 className="pt-2 text-3xl font-bold">What would you say to {name}?</h1></label>
                  <textarea id="feedback" autoFocus value={feedback} onChange={(e) => setFeedback(e.target.value)} disabled={busy} rows={5} maxLength={1500} placeholder="Help them find it without giving it away" className="field ruled mt-5 resize-y text-lg" />
                  <div className="flex flex-wrap gap-3 pt-3">
                    <MicButton value={feedback} disabled={busy} onChange={(text) => { setFeedback(text); setSpoken(true); }} />
                    <BusyButton busy={busy} disabled={feedback.trim().length < 5} className="grow text-lg">Send to {name}</BusyButton>
                  </div>
                  {!feedback && (
                    <div className="flex flex-wrap items-center gap-2 pt-5" role="group" aria-label="Ways to begin">
                      {STARTERS.map((s) => (
                        <button key={s} type="button" className="min-h-11 rounded-full border-2 border-ink bg-white px-4 text-base font-bold hover:bg-mark" onClick={() => {
                          setFeedback(s);
                          const box = document.querySelector<HTMLTextAreaElement>("#feedback")!;
                          box.focus();
                          requestAnimationFrame(() => box.setSelectionRange(s.length, s.length));
                        }}>{s.trim()}…</button>
                      ))}
                    </div>
                  )}
                  {error && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
                </form>
              )}

              {step === "result" && result && (
                <div className="space-y-7">
                  <div className="relative">
                    {solved && <Confetti />}
                    <h1 className="text-3xl font-bold">
                      {solved ? (clean ? "Yes, it's all correct!" : "You found it!") : result.lineCorrect ? "You found the right line" : clean ? "Surprise, this one was all correct" : result.misconceptionCorrect ? "You named the right idea" : "This one was tricky"}
                    </h1>
                    <ul className="space-y-2 pt-4">
                      <li className="flex gap-3"><Tick ok={result.lineCorrect} label={result.lineCorrect ? "Correct" : "Worth another look"} /><span><b>{clean ? "Every line holds up." : `The mistake was on line ${result.wrongLine! + 1}.`}</b></span></li>
                      {!clean && <li className="flex gap-3"><Tick ok={result.misconceptionCorrect} label={result.misconceptionCorrect ? "Correct" : "Worth another look"} /><span><b>{result.misconception}.</b></span></li>}
                    </ul>
                    <p className="pt-3">{result.explanation}</p>
                  </div>

                  {result.aiEnabled && (
                    <>
                      <div>
                        <h2 className="pb-3 text-xl font-bold">Your feedback</h2>
                        {coaching ? (
                          <motion.div key={tries} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <CoachingCard coaching={retry?.coaching ?? coaching} clean={Boolean(clean)} before={retry?.before} />
                            {chat.length === 1 && tries < MAX_RETRIES && Object.values(coaching.rubric).some((r) => !r.met) && (
                              <TryAgain url={`/api/attempts/${question.attemptId}/retry`} name={name} feedback={feedback} tries={tries} onDone={improved} />
                            )}
                          </motion.div>
                        ) : coachError ? null : (
                          <div className="space-y-3" role="status" aria-label="Reading your feedback">{[90, 75, 82, 60].map((w) => <div key={w} className="flex items-center gap-3"><div className="skeleton size-7 rounded-full" /><div className="skeleton h-4" style={{ width: `${w}%` }} /></div>)}</div>
                        )}
                      </div>
                      {coachError && <p role="alert" className="rounded-lg bg-penwash px-4 py-3">{coachError} <button className="link" onClick={() => coach(question.attemptId)}>Try again</button></p>}
                    </>
                  )}
                  {!result.aiEnabled && <p className="rounded-xl bg-wash px-4 py-3 text-soft">Feedback coaching and student replies need AI, which isn&apos;t set up here yet. Your diagnosis still counts.</p>}
                  {question.note === "today" && <CrowdFor attemptId={question.attemptId} />}
                  {question.note === "today" && (!result.aiEnabled || coaching || coachError) && <CopyResult name={name} lineCorrect={result.lineCorrect} misconceptionCorrect={result.misconceptionCorrect} goals={coaching ? Object.values(coaching.rubric).filter((r) => r.met).length : undefined} />}
                  <button className={`btn w-full text-lg ${talking ? "max-lg:hidden" : ""}`} onClick={next}>{onward}</button>
                  <FlagButton key={question.attemptId} attemptId={question.attemptId} />
                </div>
              )}
            </motion.section>
          </AnimatePresence>
        </div>

        {/* The student's side of it sits right under their paper, so the reply is never below the fold. */}
        {talking && (
          <motion.div key={`talk-${question.attemptId}`} initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-2" aria-live="polite">
            <div className="pop-card bg-white">
              {chat.length > 0 ? (
                <Chat attemptId={question.attemptId} name={name} messages={chat} onChange={setChat} outLoud={question.canRead && spoken} />
              ) : (
                <div className="flex items-start gap-3">
                  <Avatar name={name} size={44} />
                  <p className="flex flex-wrap items-center gap-x-3 rounded-2xl rounded-tl-sm bg-wash px-4 py-3 text-soft">{name} is {coaching ? "writing back" : "reading your message"}…{coaching && <Writing />}</p>
                </div>
              )}
            </div>
            {coaching && chat.length > 0 && !clean && <WeekLater key={`${question.attemptId}-${outcomeOf(coaching, chat)}`} attemptId={question.attemptId} name={name} personality={question.personality} isCode={question.isCode} paper={question.paper} />}
            <button className="btn w-full text-lg lg:hidden" onClick={next}>{onward}</button>
          </motion.div>
        )}
      </div>
    </>
  );
}
