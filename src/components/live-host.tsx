"use client";
import { Paper } from "./paper";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { post } from "@/lib/client";
import type { LiveState } from "@/lib/live-types";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { Confetti } from "./confetti";
import { LABELS } from "./coaching-card";
import { useLive } from "./use-live";
import { WorkSheet } from "./work-sheet";
import { mathText } from "@/lib/math-text";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const share = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);

/** Everyone who joined, as faces that pop in. */
function Faces({ faces, joined, size = 52 }: { faces: string[]; joined: number; size?: number }) {
  const from = joined - faces.length;
  return (
    <ul className="flex flex-wrap gap-2" aria-hidden>
      <AnimatePresence initial={false}>
        {faces.map((f, i) => <motion.li key={from + i} initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 420, damping: 15 }} className="rounded-full border-2 border-ink"><Avatar name={f} mood="happy" size={size} /></motion.li>)}
      </AnimatePresence>
    </ul>
  );
}

/** The join code, chalked on a little board with a tray, the way a teacher would write it up. */
function ChalkCode({ code }: { code: string }) {
  return (
    <div className="chalkboard">
      <p className="chalkboard-face">
        <span className="chalk-ghost" style={{ top: "0.45rem", left: "0.8rem", rotate: "-5deg" }} aria-hidden>y = mx + b</span>
        <span className="chalk-ghost" style={{ bottom: "0.5rem", left: "38%", rotate: "3deg" }} aria-hidden>mitosis</span>
        <span className="sr-only">Code {code.split("").join(" ")}</span>
        <span className="chalk" aria-hidden>{code.split("").map((c, i) => <span key={i} className="chalk-char" style={{ "--i": i } as CSSProperties}>{c}</span>)}</span>
      </p>
      <span className="chalkboard-tray" aria-hidden>
        <svg viewBox="0 0 90 20">
          <circle cx="7" cy="18.4" r="1.1" fill="#fff" opacity=".85" />
          <circle cx="11.5" cy="19" r=".7" fill="#fff" opacity=".7" />
          <rect x="14" y="12" width="26" height="7" rx="3.5" fill="#fbf8ef" stroke="#1c1d3b" strokeWidth="1.6" />
          <rect x="48" y="2.5" width="38" height="11" rx="3" fill="#3346d3" stroke="#1c1d3b" strokeWidth="1.6" />
          <rect x="48" y="12.5" width="38" height="6.5" rx="1.5" fill="#d8d2c4" stroke="#1c1d3b" strokeWidth="1.6" />
        </svg>
      </span>
    </div>
  );
}

function Bar({ label, n, of, right, delay = 0 }: { label: string; n: number; of: number; right: boolean; delay?: number }) {
  const still = useReducedMotion();
  return (
    <li className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-lg">
      <span className={right ? "font-bold" : ""}>{label}</span>
      <span className="relative flex h-9 items-center overflow-hidden rounded-lg bg-wash">
        <motion.span className={`absolute inset-0 origin-left forced-colors:border-x-8 forced-colors:border-y-2 ${right ? "bg-[#7fdfae]" : "bg-[#c9cadb]"}`} initial={still ? false : { scaleX: 0 }} animate={{ scaleX: share(n, of) / 100 }} transition={{ type: "spring", stiffness: 110, damping: 20, delay }} />
        {right && <b className="relative pl-3">Right</b>}
      </span>
      <b className="text-right tabular-nums">{n}</b>
    </li>
  );
}

/** The big screen. Phones follow along with whatever this shows. */
export function LiveHost({ first, qr, address }: { first: LiveState; qr: { d: string; size: number }; address: string }) {
  const [live, setLive] = useLive(first.code, first);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { code, step, total, shown, done, joined, faces, answered, student, result, summary } = live!;
  const go = async (finish = false) => {
    setBusy(true);
    setError("");
    try {
      setLive(await post<LiveState>(`/api/live/${code}/next`, { step, shown, finish }));
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  // A presentation clicker sends Page Down. The right arrow works too.
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "PageDown") || e.repeat || busy || done) return;
      e.preventDefault();
      go();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });
  const last = step === total - 1;
  const main = (label: string) => <><BusyButton busy={busy} onClick={() => go()} className="w-full text-xl">{label}</BusyButton>{error && <p role="alert" className="pt-3 font-bold text-pen">{error}</p>}</>;

  if (step < 0 && !done) {
    return (
      <main className="under-nav dots grow bg-[#7fdfae]"><Paper />
        <div className="wrap grid items-center gap-12 py-10 lg:grid-cols-[auto_1fr] lg:py-14">
          <div className="pop-card mx-auto w-full max-w-sm bg-white">
            <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} role="img" aria-label="QR code to join this round" shapeRendering="crispEdges" className="w-full"><path d={qr.d} fill="#1c1d3b" /></svg>
          </div>
          <div>
            <h1 className="text-4xl font-bold sm:text-5xl">Scan to join</h1>
            <p className="pt-4 text-xl">Or go to <b className="break-words">{address}</b> and type</p>
            <ChalkCode code={code} />
            <p className="pt-8 pb-3 text-xl font-bold" aria-live="polite">{joined ? `${people(joined)} here` : "Waiting for the first phone…"}</p>
            <div className="min-h-14"><Faces faces={faces} joined={joined} /></div>
            <div className="max-w-sm pt-7">{main("Meet the first student")}<p className="pt-5">You can also use the right arrow key or a clicker.</p></div>
          </div>
        </div>
      </main>
    );
  }

  if (summary) {
    const right = summary.rows.reduce((n, r) => n + r.right, 0);
    const all = summary.rows.reduce((n, r) => n + r.total, 0);
    const answeredRows = summary.rows.filter((r) => r.total);
    const [hardest, next] = [...answeredRows].sort((a, b) => a.right / a.total - b.right / b.total);
    const onlyOne = hardest && (!next || hardest.right / hardest.total < next.right / next.total);
    return (
      <main className="under-nav dots grow bg-[#7fdfae]"><Paper />
        <div className="wrap relative max-w-5xl py-10 sm:py-14">
          {right > 0 && <Confetti />}
          <h1 className="text-4xl font-bold sm:text-5xl">{all ? `This room found ${share(right, all)}% of them` : "That's the end of the round"}</h1>
          {hardest && (hardest.right === hardest.total ? <p className="pt-4 text-xl">Nobody missed a single one.</p> : onlyOne && <p className="pt-4 text-xl"><b>{hardest.name}</b> fooled the most people.</p>)}
          <div className="grid items-start gap-7 pt-9 lg:grid-cols-[1.5fr_1fr]">
            <section className="panel">
              <h2 className="pb-4 text-2xl font-bold">Each student</h2>
              <ul className="space-y-4">
                {summary.rows.map((r) => (
                  <li key={r.prompt} className="flex items-center gap-4">
                    <Avatar name={r.name} size={52} />
                    <span className="min-w-0 grow"><b className="block leading-snug">{mathText(r.prompt)}</b><span className="text-soft">{r.name}</span></span>
                    <b className="text-2xl tabular-nums">{r.total ? `${share(r.right, r.total)}%` : "–"}</b>
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel">
              <h2 className="pb-1 text-2xl font-bold">How the room gives feedback</h2>
              {summary.wroteFeedback ? (
                <ul className="space-y-3 pt-3">{Object.values(LABELS).map(([label], i) => <li key={label} className="flex items-baseline justify-between gap-4 text-lg"><span>{label}</span><b className="text-2xl tabular-nums">{share(summary.goals[i], summary.wroteFeedback)}%</b></li>)}</ul>
              ) : <p>Nobody wrote any this time.</p>}
            </section>
          </div>
          <Link href="/live" className="btn mt-9">Start another round</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="under-nav dots grow bg-[#8ec5ff]"><Paper />
      <div className="wrap py-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-6">
          <p className="text-lg font-bold">Student {step + 1} of {total} · {student!.context}</p>
          <p className="rounded-full bg-white px-4 py-1.5 text-lg shadow-md">Join with <b className="font-mono tracking-widest">{code}</b></p>
        </div>
        <div className="grid items-start gap-9 lg:grid-cols-[1.25fr_1fr] lg:grid-rows-[auto_1fr]">
          <div className="min-w-0 lg:[zoom:1.15]"><WorkSheet key={step} studentName={student!.name} personality={student!.personality} prompt={student!.prompt} lines={student!.lines} isCode={student!.isCode} mood={result?.wrongLine === null ? "happy" : "neutral"} result={result} /></div>
          <section className="pop-card bg-white sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-live="polite">
            {result ? (
              <>
                <h1 className="text-3xl font-bold">{result.wrongLine === null ? "There was no mistake!" : `It was line ${result.wrongLine + 1}`}</h1>
                {result.misconception && <p className="pt-2 text-lg font-bold">{result.misconception}.</p>}
                <p className="pt-2 text-lg">{result.explanation}</p>
                <ul className="space-y-2 pt-5">{result.picks.map((p, i) => <Bar key={String(p.line)} label={p.line === null ? "No mistake" : `Line ${p.line + 1}`} n={p.count} of={answered} right={p.line === result.wrongLine} delay={0.1 + i * 0.07} />)}</ul>
                <div className="pt-7">{main(last ? "See how the room did" : "Next student")}</div>
                {!last && <p className="pt-4 text-center"><button className="link" disabled={busy} onClick={() => go(true)}>Finish here</button></p>}
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold">Which line goes wrong?</h1>
                <p className="pt-2 text-lg">Tap it on your phone. Or there may be no mistake at all.</p>
                <p className="pt-7 text-5xl font-extrabold tabular-nums font-display">{answered}<span className="text-2xl font-bold"> of {joined} answered</span></p>
                <div className="mt-3 h-4 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full origin-left bg-desk transition-transform duration-500" style={{ transform: `scaleX(${joined ? Math.min(1, answered / joined) : 0})` }} /></div>
                <div className="pt-5"><Faces faces={faces} joined={joined} size={38} /></div>
                <div className="pt-7">{main("Show the results")}</div>
              </>
            )}
          </section>
          {result && result.words.length > 0 && (
            <section>
              <h2 className="pb-3 text-2xl font-bold">What people here would say</h2>
              <ul className="space-y-3">{result.words.map((w, i) => <motion.li key={w + i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.25 }} className="w-fit max-w-full rounded-2xl rounded-bl-sm border-2 border-ink bg-mark px-5 py-3 text-xl leading-snug break-words">{w}</motion.li>)}</ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
