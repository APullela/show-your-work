"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Card } from "@/lib/warm-up";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { Tick } from "./coaching-card";
import { Confetti } from "./confetti";
import { mathText } from "@/lib/math-text";

const SECONDS = 60;
const CALM = 10;
const BEST = "warm_up_best";
const readBest = () => { try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; } };

const never = () => () => {};

/** One finished card, so it's clear what to do before the clock starts. */
function Example() {
  return (
    <figure className="relative mx-auto w-full max-w-md lg:mt-2">
      <figcaption className="pb-4 text-lg font-bold">Like this one</figcaption>
      <div className="relative">
        <span aria-hidden className="absolute inset-0 rotate-6 rounded-lg bg-white/60 shadow-md" />
        <span aria-hidden className="absolute inset-0 rotate-3 rounded-lg bg-white/80 shadow-md" />
        <div className="sheet relative">
          <div className="flex items-start gap-3"><Avatar name="Benji" mood="happy" /><p className="min-w-0"><span className="block text-soft">Benji</span><b className="text-lg leading-snug">Which is greater, 0.35 or 0.8?</b></p></div>
          <p className="hand-neat mt-4 border-b-2 border-rule pb-2 text-2xl">More digits means more, so 0.35 is greater.</p>
          <ul className="space-y-2 pt-5">
            {["Mixes up tens and tenths", "Thinks a longer decimal is always larger", "Thinks every decimal is less than zero"].map((o, i) => (
              <li key={o} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2 leading-snug ${i === 1 ? "bg-[#7fdfae] font-bold" : "bg-wash"}`}>{o}{i === 1 && <Tick ok label="Right" />}</li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
}

/** Name the idea behind a wrong line, again and again. With a 60-second clock, or with no clock and ten students. */
export function WarmUp({ subjects, tabs }: { subjects: string[]; /** Out of the way while the clock runs */ tabs?: React.ReactNode }) {
  const still = useReducedMotion();
  const [subject, setSubject] = useState("all");
  const [cards, setCards] = useState<Card[]>([]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [timed, setTimed] = useState(true);
  const [left, setLeft] = useState(SECONDS);
  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [busy, setBusy] = useState<null | "timed" | "calm">(null);
  const [error, setError] = useState("");
  const [best, setBest] = useState({ score: 0, beaten: false });
  const ends = useRef(0);
  const choices = useRef<HTMLUListElement>(null);
  const typing = useRef(false);
  const right = answers.filter(Boolean).length;
  const bestYet = useSyncExternalStore(never, readBest, () => 0);

  const finish = useCallback(() => {
    setPhase("end");
    window.scrollTo({ top: 0 });
    if (!timed) return;
    const before = readBest();
    setBest({ score: Math.max(before, right), beaten: right > before && before > 0 });
    try { localStorage.setItem(BEST, String(Math.max(before, right))); } catch {}
  }, [timed, right]);
  const start = async (clock: boolean) => {
    setBusy(clock ? "timed" : "calm");
    setError("");
    const stack = await fetch(`/api/warm-up?subject=${encodeURIComponent(subject)}`, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Card[]>) : null)).catch(() => null);
    setBusy(null);
    if (!stack?.length) return setError("We couldn't load the cards. Please try again.");
    setCards(clock ? stack : stack.slice(0, CALM));
    setAt(0);
    setPicked(null);
    setAnswers([]);
    setTimed(clock);
    setLeft(SECONDS);
    ends.current = Date.now() + SECONDS * 1000;
    setPhase("play");
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (phase !== "play" || !timed) return;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((ends.current - Date.now()) / 1000));
      setLeft(now);
      if (!now) { clearInterval(timer); finish(); }
    }, 200);
    return () => clearInterval(timer);
  }, [phase, timed, finish]);

  // With the clock running, the next student comes by itself. Without it, the teacher decides.
  const next = useCallback(() => {
    setPicked(null);
    if (at + 1 >= cards.length) finish();
    else setAt(at + 1);
  }, [at, cards.length, finish]);
  useEffect(() => {
    if (!picked || !timed || phase !== "play") return;
    const timer = setTimeout(next, picked === cards[at].answer ? 450 : 1900);
    return () => clearTimeout(timer);
  }, [picked, timed, phase, next, cards, at]);

  // The old choices go away with each card, so a teacher on a keyboard starts at the first new one.
  useEffect(() => {
    if (phase === "play" && typing.current) choices.current?.querySelector("button")?.focus();
  }, [at, phase]);

  if (phase === "start") {
    return (
      <>
        {tabs}
        <h1 className="text-4xl font-bold sm:text-5xl">60-second warm-up</h1>
        <p className="max-w-2xl pt-4 pb-9 text-lg">Read a student&apos;s wrong line. Pick the idea behind it. How many can you get in a minute?</p>
        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
        <div className="pop-card bg-white sm:p-8">
          <label className="block pb-6">
            <span className="block pb-1 font-bold">Subject</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="field">
              <option value="all">A bit of everything</option>
              {subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <BusyButton busy={busy === "timed"} disabled={busy !== null} onClick={(e) => { typing.current = e.detail === 0; start(true); }} className="w-full text-lg">Start the clock</BusyButton>
          <BusyButton quiet busy={busy === "calm"} disabled={busy !== null} onClick={(e) => { typing.current = e.detail === 0; start(false); }} className="mt-4 w-full">{CALM} students, no clock</BusyButton>
          {bestYet > 0 && <p className="pt-5 text-center">Your best so far: <b>{bestYet} in a minute</b></p>}
          {error && <p role="alert" className="pt-4 font-bold text-pen">{error}</p>}
        </div>
        <Example />
        </div>
      </>
    );
  }

  if (phase === "end") {
    const missed = cards.slice(0, answers.length).filter((_, i) => !answers[i]);
    return (
      <div className="relative">
        {tabs}
        {(timed ? right > 2 : right >= cards.length * 0.7) && <Confetti />}
        <h1 className="text-4xl font-bold sm:text-5xl">{right ? `You got ${right}${timed ? " in a minute" : ` of ${cards.length}`}` : "That's a tough start"}</h1>
        <p className="pt-3 text-lg" aria-live="polite">{!timed ? "No rush, no pressure." : best.beaten ? "That's your new best!" : best.score > right ? `Your best is ${best.score}.` : `You saw ${answers.length} ${answers.length === 1 ? "student" : "students"}.`}</p>
        <div className="flex flex-wrap gap-4 pt-7"><button className="btn" onClick={() => setPhase("start")}>Go again</button><Link href="/today" className="btn btn-quiet">Help a student</Link></div>
        {missed.length > 0 && (
          <section className="panel mt-10">
            <h2 className="text-2xl font-bold">Worth another look</h2>
            <ul className="divide-y-2 divide-line pt-3">
              {missed.map((c) => (
                <li key={c.id} className="py-4">
                  <p className="text-soft">{c.name} · {c.course}</p>
                  <p className="whitespace-pre-line">{mathText(c.prompt)}</p>
                  <p className={`pt-1 ${c.isCode ? "hand-code text-xl" : "hand-neat text-xl"}`}>{mathText(c.line)}</p>
                  <p className="mt-2 w-fit rounded-lg bg-mark px-3 py-1"><b>{c.answer}</b></p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const card = cards[at];
  return (
    <div className="max-sm:-mt-6">
      <h1 className="sr-only">Warm-up</h1>
      <div className="flex items-center gap-5 pb-4 sm:pb-6">
        <p className="shrink-0 text-lg font-bold">{right} right</p>
        {timed ? (
          // The clock is a pencil that wears down as the seconds go, and turns red for the last ten.
          <div className={`pencil-clock h-7 grow ${left <= 10 ? "pencil-late" : ""}`} style={{ "--f": left / SECONDS } as React.CSSProperties} aria-hidden>
            <span className="pencil-eraser" /><span className="pencil-band" /><span className="pencil-body" /><span className="pencil-tip" />
          </div>
        ) : (
          <div className="h-5 grow overflow-hidden rounded-full border-2 border-ink bg-white" aria-hidden><div className="h-full origin-left bg-ink transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${at / cards.length})` }} /></div>
        )}
        <p className="w-16 shrink-0 text-right text-lg font-bold tabular-nums">{timed ? `${left} s` : `${at + 1} of ${cards.length}`}</p>
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={card.id} initial={still ? false : { x: 60, opacity: 0, rotate: 1.5 }} animate={{ x: 0, opacity: 1, rotate: 0 }} exit={still ? { opacity: 0 } : { x: -90, opacity: 0, rotate: -2 }} transition={{ duration: 0.2 }}>
          <article className="sheet">
            <header className="flex items-start gap-3">
              <Avatar name={card.name} mood={picked === card.answer ? "happy" : "neutral"} size={48} />
              <div className="min-w-0"><p className="leading-snug text-soft max-sm:text-base">{card.name} · {card.course}</p><p className="leading-snug font-bold whitespace-pre-line sm:text-lg">{mathText(card.prompt)}</p></div>
            </header>
            <p className={`mt-3 border-b-2 border-rule pb-2 max-sm:leading-snug sm:mt-4 ${card.isCode ? "hand-code" : "hand-neat"} text-xl sm:text-2xl`}>{mathText(card.line)}</p>
          </article>
        </motion.div>
      </AnimatePresence>
      <h2 className="pt-4 pb-2.5 text-lg font-bold sm:pt-7 sm:pb-3 sm:text-xl">What does {card.name} think?</h2>
      <ul ref={choices} className="space-y-2.5 sm:space-y-3">
        {card.options.map((o) => {
          const show = picked !== null && (o === card.answer || o === picked);
          return (
            <li key={card.id + o}>
              <button disabled={picked !== null} onClick={(e) => { typing.current = e.detail === 0; setPicked(o); setAnswers([...answers, o === card.answer]); }} className={`lift flex min-h-13 w-full items-center justify-between gap-4 rounded-2xl border-2 border-ink px-4 py-2.5 text-left leading-snug sm:min-h-14 sm:px-5 sm:py-3 sm:text-lg ${show ? (o === card.answer ? "bg-[#7fdfae] font-bold" : "bg-penwash") : "bg-white"}`}>{o}{show && <Tick ok={o === card.answer} />}</button>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">{picked && (picked === card.answer ? "Right." : `Not quite. ${card.answer}.`)}</p>
      {!timed && picked && <button className="btn mt-6" autoFocus onClick={(e) => { typing.current = e.detail === 0; next(); }}>{at + 1 === cards.length ? "See how I did" : "Next student"}</button>}
    </div>
  );
}
