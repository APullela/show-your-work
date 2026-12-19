"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { post } from "@/lib/client";
import type { AnswerResult, Coaching, PublicQuestion, StudentReply } from "@/lib/types";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { CoachingCard, Tick } from "./coaching-card";
import { SheetSkeleton, WorkSheet } from "./work-sheet";

type Step = "line" | "name" | "feedback" | "result";

export function PracticeRoom({ practiceId, aiEnabled }: { practiceId: string; aiEnabled: boolean }) {
  const router = useRouter();
  const [question, setQuestion] = useState<PublicQuestion | null>(null);
  const [step, setStep] = useState<Step>("line");
  const [line, setLine] = useState<number | null>(null);
  const [misconception, setMisconception] = useState("");
  const [ownWords, setOwnWords] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [coaching, setCoaching] = useState<Coaching | null>(null);
  const [reply, setReply] = useState<StudentReply | null>(null);
  const [coachError, setCoachError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { question: next } = await post<{ question: PublicQuestion | null }>(`/api/practice/${practiceId}/next`);
      if (!next) return router.replace(`/report/${practiceId}`);
      setStep("line");
      setLine(null);
      setMisconception("");
      setOwnWords(false);
      setFeedback("");
      setResult(null);
      setCoaching(null);
      setReply(null);
      setCoachError("");
      setQuestion(next);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    }
  }, [practiceId, router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => load())();
  }, [load]);

  function go(next: Step) {
    setStep(next);
    setError("");
    // On small screens the panel sits below the paper, so bring it into view.
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      if (window.innerWidth < 1024) panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function coach(attemptId: string) {
    setCoachError("");
    try {
      setCoaching(await post<Coaching>(`/api/attempts/${attemptId}/coach`));
      setReply(await post<StudentReply>(`/api/attempts/${attemptId}/reply`));
    } catch (e) {
      setCoachError((e as Error).message);
    }
  }

  async function submit() {
    if (!question) return;
    setBusy(true);
    setError("");
    try {
      const answer = await post<AnswerResult>(`/api/attempts/${question.attemptId}/submit`, {
        line,
        misconception: line === null ? null : misconception,
        feedback,
      });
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
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-6">
        <p className="font-bold">{question.context}</p>
        <div className="flex items-center gap-1.5" role="img" aria-label={`Question ${question.position} of ${question.total}`}>
          {Array.from({ length: question.total }, (_, i) => (
            <span key={i} className={`h-2.5 rounded-full transition-all duration-300 ${i + 1 === question.position ? "w-8 bg-ink" : i + 1 < question.position ? "w-2.5 bg-ink" : "w-2.5 bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <motion.div key={question.attemptId} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="min-w-0">
          <WorkSheet
            {...question}
            mood={reply ? (reply.understood ? "happy" : "confused") : "neutral"}
            selected={line}
            result={result}
            onSelect={step === "result" || busy ? undefined : (i) => { setLine(i); go(misconception ? "feedback" : "name"); }}
          />
        </motion.div>

        <div ref={panel} tabIndex={-1} className="min-w-0 scroll-mt-4 outline-none" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.section key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {step === "line" && (
                <>
                  <h1 className="text-3xl font-bold">Where does {name}&apos;s thinking go wrong?</h1>
                  <p className="pt-3 text-lg text-soft">Click that line on the paper. Some students get everything right.</p>
                  <button className="btn btn-quiet mt-6" onClick={() => { setLine(null); setMisconception(""); go("feedback"); }}>There&apos;s no mistake</button>
                </>
              )}

              {step === "name" && line !== null && (
                <>
                  <p className="font-bold text-soft">You picked line {line + 1}</p>
                  <h1 className="pt-1 text-3xl font-bold">What does {name} misunderstand?</h1>
                  <ul className="space-y-2 pt-5">
                    {question.options.map((o) => (
                      <li key={o}>
                        <button onClick={() => { setMisconception(o); setOwnWords(false); go("feedback"); }} className="min-h-13 w-full rounded-xl border-2 border-line px-4 py-3 text-left transition-colors hover:border-ink hover:bg-mark">{o}</button>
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
                  <textarea id="feedback" autoFocus value={feedback} onChange={(e) => setFeedback(e.target.value)} disabled={busy} rows={5} maxLength={1500} placeholder="Help them find it without giving it away" className="field mt-5 resize-y text-lg" />
                  {error && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
                  <BusyButton busy={busy} disabled={feedback.trim().length < 5} className="mt-4 w-full text-lg">Send to {name}</BusyButton>
                </form>
              )}

              {step === "result" && result && (
                <div className="space-y-7">
                  <div>
                    <h1 className="text-3xl font-bold">
                      {result.lineCorrect && result.misconceptionCorrect ? (clean ? "Right, it's all correct" : "You found it") : result.lineCorrect ? "Right line, different reason" : clean ? "This one had no mistake" : result.misconceptionCorrect ? "Right idea, different line" : "Not quite this time"}
                    </h1>
                    <ul className="space-y-2 pt-4">
                      <li className="flex gap-3"><Tick ok={result.lineCorrect} label={result.lineCorrect ? "Correct" : "Missed"} /><span><b>{clean ? "There was no wrong line." : `The wrong line was line ${result.wrongLine! + 1}.`}</b></span></li>
                      {!clean && <li className="flex gap-3"><Tick ok={result.misconceptionCorrect} label={result.misconceptionCorrect ? "Correct" : "Missed"} /><span><b>{result.misconception}.</b></span></li>}
                    </ul>
                    <p className="pt-3">{result.explanation}</p>
                  </div>

                  {result.aiEnabled && (
                    <>
                      <div>
                        <h2 className="pb-3 text-xl font-bold">Your feedback</h2>
                        {coaching ? (
                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}><CoachingCard coaching={coaching} clean={Boolean(clean)} /></motion.div>
                        ) : coachError ? null : (
                          <div className="space-y-3" role="status" aria-label="Reading your feedback">{[90, 75, 82, 60].map((w) => <div key={w} className="flex items-center gap-3"><div className="skeleton size-7 rounded-full" /><div className="skeleton h-4" style={{ width: `${w}%` }} /></div>)}</div>
                        )}
                      </div>
                      {(coaching || reply) && (!coachError || reply) && (
                        <div className="flex items-start gap-3">
                          <Avatar name={name} size={44} mood={reply ? (reply.understood ? "happy" : "confused") : "neutral"} />
                          <div className="min-h-12 rounded-2xl rounded-tl-sm bg-wash px-4 py-3">
                            {reply ? <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}><b className="sr-only">{name} says: </b>{reply.text}</motion.p> : <p className="text-soft">{name} is writing back…</p>}
                          </div>
                        </div>
                      )}
                      {coachError && <p role="alert" className="rounded-lg bg-penwash px-4 py-3">{coachError} <button className="link" onClick={() => coach(question.attemptId)}>Try again</button></p>}
                    </>
                  )}
                  {!result.aiEnabled && <p className="rounded-xl bg-wash px-4 py-3 text-soft">Feedback coaching and student replies need AI, which isn&apos;t set up here yet. Your diagnosis still counts.</p>}
                  <button className="btn w-full text-lg" onClick={next}>{question.position >= question.total ? "See my report" : "Next student"}</button>
                </div>
              )}
            </motion.section>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
