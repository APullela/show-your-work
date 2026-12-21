"use client";
import { useEffect, useId, useState } from "react";
import { mathText } from "@/lib/math-text";
import type { AnswerResult, Mood, Personality } from "@/lib/types";
import { Scribble } from "./scribble";
import { PrintWriting } from "./print-writing";
import { useReadAloud } from "./read-aloud";
import { Avatar } from "./avatar";

type Props = {
  studentName: string;
  personality: Personality;
  prompt: string;
  lines: string[];
  isCode: boolean;
  canRead?: boolean;
  mood?: Mood;
  selected?: number | null;
  /** Lines a hint has ruled out */
  cleared?: number[];
  onSelect?: (line: number) => void;
  result?: Pick<AnswerResult, "wrongLine" | "correction"> | null;
  /** A teacher's rubber stamp that lands on the paper once it's marked */
  stamp?: { text: string; good: boolean } | null;
  /** The lines are written out one at a time, as if the student just handed it in */
  ink?: boolean;
  /** The teacher's feedback, written on the paper in red pen and signed */
  note?: { text: string; by: string } | null;
  /** The number keys pick lines, and the line numbers look like keys */
  keys?: boolean;
  /** A gold star stuck on the corner, for feedback that met every goal */
  star?: boolean;
  /** Graph paper for math and physics, engineering paper for the other sciences, lined paper for the rest */
  paper?: "graph" | "lab";
};

/** Keys pressed while typing in a box belong to the box. */
export const typingIn = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

const handFor = (personality: Personality, isCode: boolean) =>
  isCode ? "hand-code" : personality === "rushed" || personality === "overconfident" ? "hand-quick" : "hand-neat";

/** One student's paper. Lines are buttons until the answer is in, then the correction is written on it. */
export function WorkSheet({ studentName, personality, prompt, lines, isCode, canRead = false, mood, selected = null, cleared = [], onSelect, result, stamp, ink = false, note, keys = false, star = false, paper }: Props) {
  const { reading, button } = useReadAloud(studentName, lines);
  const [down, setDown] = useState<number | null>(null);
  useEffect(() => {
    if (!keys || !onSelect) return;
    const press = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || typingIn(e.target)) return;
      const i = Number(e.key) - 1;
      if (!Number.isInteger(i) || i < 0 || i >= lines.length) return;
      e.preventDefault();
      setDown(i);
      onSelect(i);
    };
    const lift = () => setDown(null);
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", lift);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", lift);
    };
  }, [keys, onSelect, lines.length]);
  return (
    <article className="sheet" data-paper={paper} aria-label={`${studentName}'s work`}>
      {star && <GoldStar />}
      <header className="flex items-start gap-3 pb-4 max-sm:flex-wrap max-sm:items-center">
        <Avatar name={studentName} mood={mood} />
        {/* On a phone the question gets its own row, so it isn't squeezed between the face and the button. */}
        <div className="min-w-0 max-sm:contents">
          <p className="max-sm:min-w-0 max-[350px]:min-w-min! max-sm:flex-1 max-sm:leading-tight"><b>{studentName}</b> <span className="text-soft max-sm:block max-sm:text-sm max-[380px]:hidden!"><span className="max-sm:hidden">· </span>{personality}</span></p>
          <p className="max-sm:order-last max-sm:basis-full whitespace-pre-line text-lg leading-snug font-bold">{mathText(prompt)}</p>
        </div>
        {canRead && <div className="ml-auto flex shrink-0 gap-2">{!isCode && <PrintWriting />}{button}</div>}
      </header>
      <ol className={`${handFor(personality, isCode)} text-[1.3rem] leading-snug`}>
        {lines.map((line, i) => {
          const fine = cleared.includes(i);
          const wrong = result?.wrongLine === i;
          const text = (
            <>
              <span className={`line-num absolute top-3 -left-9 w-6 text-center font-sans text-base text-soft ${keys && onSelect && i < 9 ? "keycap" : ""}`} data-n={i + 1} data-down={down === i || undefined} aria-hidden />
              {reading === i && <span className="absolute inset-x-0 inset-y-1 rounded bg-goodwash" />}
              {selected === i && <span className="highlight absolute inset-x-0 inset-y-1 rounded bg-desk/70" />}
              <span className={`relative ${ink ? "ink" : ""} ${wrong ? "line-through decoration-pen decoration-[3px]" : ""}`} style={ink ? { "--i": i } as React.CSSProperties : undefined}>{mathText(line)}</span>
              {fine && <span className="tick-in relative ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-good text-white" aria-hidden><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l5 5L19 7" /></svg></span>}
            </>
          );
          const box = "relative flex min-h-13 w-full items-center px-2 py-2 text-left";
          return (
            <li key={i} className={`${onSelect ? "" : "border-b-2 border-rule"} transition-opacity duration-300 ${onSelect && selected !== null && selected !== i ? "opacity-70 hover:opacity-100 focus-within:opacity-100" : ""}`}>
              {onSelect ? (
                <button type="button" onClick={() => onSelect(i)} aria-pressed={selected === i} aria-keyshortcuts={keys && i < 9 ? String(i + 1) : undefined} aria-label={`Line ${i + 1}: ${line}${fine ? " (this line is fine)" : ""}`} className={`${box} my-1 rounded-lg border-2 border-ink/55 hover:border-ink hover:bg-mark/60`}>{text}</button>
              ) : (
                <div className={box}>{text}</div>
              )}
              {wrong && result.correction && (
                <p className="wipe px-2 pb-3 font-bold whitespace-pre-wrap text-pen" style={{ animationDelay: "0.35s" }}>
                  <span className="sr-only">Corrected: </span>{result.correction}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {result && result.wrongLine === null && <p className="wipe pt-4 text-lg font-bold text-right">No mistake here. This work is correct.</p>}
      {note && <TeacherNote key={note.text} {...note} />}
      {stamp && (
        <span aria-hidden className={`stamp pointer-events-none relative z-10 mt-4 ml-auto block w-fit ${note ? "" : "sm:absolute sm:right-5 sm:bottom-3 sm:mt-0"} font-display text-xl sm:text-3xl font-bold tracking-wider uppercase ${stamp.good ? "text-pen" : "text-[#3346d3]"}`}>
          <span className="block rounded-xl border-[3px] border-current p-[3px]"><span className="block rounded-lg border-2 border-current px-4 py-1">{stamp.text}</span></span>
        </span>
      )}
    </article>
  );
}

const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + (k * Math.PI) / 5;
  const r = k % 2 ? 12.8 : 28;
  return `${(32 + r * Math.cos(a)).toFixed(1)},${(33 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

/** A teacher's gold foil star. It lands on the corner of the paper, then light runs across it. */
function GoldStar() {
  const id = useId();
  return (
    <span className="gold-star pointer-events-none absolute -top-6 -right-5 z-10 size-17" role="img" aria-label="Gold star: your feedback met every goal">
      <svg viewBox="0 0 64 64" className="size-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}f`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6b0" />
            <stop offset="0.45" stopColor="#ffd23f" />
            <stop offset="1" stopColor="#d99a00" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" x2="1">
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}c`}><polygon points={STAR} /></clipPath>
        </defs>
        <polygon points={STAR} fill="#fff" stroke="#fff" strokeWidth="9" strokeLinejoin="round" />
        <polygon points={STAR} fill={`url(#${id}f)`} stroke="#c48a00" strokeWidth="1.5" strokeLinejoin="round" />
        <g clipPath={`url(#${id}c)`}><rect className="glint" x="14" y="-12" width="22" height="90" fill={`url(#${id}g)`} transform="rotate(24 32 32)" /></g>
      </svg>
    </span>
  );
}

/** The teacher's words go onto the paper one after another in red pen, then get signed with a flourish. */
function TeacherNote({ text, by }: { text: string; by: string }) {
  const parts = text.trim().split(/(\s+)/);
  const step = Math.min(45, 1600 / Math.max(1, parts.filter((p) => p.trim()).length));
  let n = 0;
  const words = parts.map((p, i) => (p.trim() ? <span key={i} className="ink-word" style={{ "--d": `${800 + n++ * step}ms` } as React.CSSProperties}>{p}</span> : p));
  const end = 800 + n * step;
  return (
    <p className="hand-quick mt-6 -rotate-1 text-[1.2rem] leading-snug whitespace-pre-wrap wrap-break-word text-pen">
      <span className="sr-only">Your note: </span>{words}
      {by && (
        <span className="fade-late relative ml-2 inline-block whitespace-nowrap" style={{ animationDelay: `${end}ms` }}>&ndash; {by}
          <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-3 w-full overflow-visible" aria-hidden>
            <path pathLength={1} className="draw-on" style={{ animationDelay: `${end + 300}ms` }} d="M3 8c16-5 34-7 52-4s30 3 42-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      )}
    </p>
  );
}

export function SheetSkeleton({ label }: { label: string }) {
  return (
    <div className="sheet" role="status">
      <div className="flex gap-3 pb-6"><div className="skeleton size-14 rounded-full" /><div className="grow space-y-2 pt-1"><div className="skeleton h-4 w-28" /><div className="skeleton h-5 w-4/5" /></div></div>
      <Scribble />
      <div className="hidden motion-reduce:block">{[80, 62, 74, 50].map((w) => <div key={w} className="flex min-h-13 items-center border-b-2 border-rule"><div className="skeleton h-4" style={{ width: `${w}%` }} /></div>)}</div>
      <p className="pt-5 text-soft">{label}</p>
    </div>
  );
}
