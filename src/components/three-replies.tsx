"use client";
import { flyPlane } from "@/lib/fly-plane";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { askJordan, type Reaction } from "@/lib/jordan";
import { Avatar } from "./avatar";
import { LABELS, Tick } from "./coaching-card";
import { LiquidHeart } from "./effects";
import { Calendar } from "./week-later";
import { mathText } from "@/lib/math-text";

const REPLIES: (Reaction & { say: string })[] = [
  { say: "That's wrong. The answer is 30x(3x² + 1)⁴.", answer: "Oh. Okay, I'll write that down.", mood: "neutral", after: "Jordan has the answer, but will make the same mistake on the next one.", met: [false, false, false, false] },
  { say: "Good try, Jordan! Check your work.", answer: "I did check it. Which part is wrong?", mood: "confused", after: "It's kind, but Jordan doesn't know where to look.", met: [true, false, false, true] },
  { say: "Your power step is great. In line 3, what does 3x² + 1 do when x changes?", answer: "It changes too. So I need its derivative. Times 6x!", mood: "happy", after: "Jordan fixed it, and you never gave the answer away.", met: [true, true, true, true] },
];

const OWN = REPLIES.length;

/** A new question a week later. Jordan only gets it if the reply helped. */
function JordanLater({ stuck }: { stuck: boolean }) {
  const still = useReducedMotion();
  const [step, setStep] = useState<"before" | "waiting" | "after">("before");
  useEffect(() => {
    if (step !== "waiting") return;
    const timer = setTimeout(() => setStep("after"), still ? 0 : 1700);
    return () => clearTimeout(timer);
  }, [step, still]);
  const after = step === "after";
  return (
    <div className={`mt-5 flex gap-4 rounded-2xl border-2 border-ink p-4 transition-colors ${after ? (stuck ? "bg-[#7fdfae]" : "bg-[#ffab73]") : "bg-[#c0aaff]"}`}>
      <Calendar running={step === "waiting"} done={after} />
      {after ? (
        <div className="min-w-0">
          <p className="text-lg leading-snug font-bold">{stuck ? "One week later: it stuck" : "One week later: it's back"}</p>
          <p className="pt-1 leading-snug">New question: find dy/dx if y = (x³ + 2)⁴</p>
          <p className="hand-neat mt-2 flex flex-wrap items-center gap-x-3 rounded-lg bg-white px-3 py-1.5 text-xl">{stuck ? <>4(x³ + 2)³ · 3x² <Tick ok /></> : <>4(x³ + 2)³ <span className="wipe font-bold text-pen">· 3x² is missing</span></>}</p>
        </div>
      ) : (
        <div className="min-w-0 grow">
          <p className="text-lg leading-snug font-bold">Will it stick?</p>
          <button className="btn btn-quiet mt-2 w-full" disabled={step === "waiting"} aria-busy={step === "waiting"} onClick={() => setStep("waiting")}>{step === "waiting" ? "A week goes by…" : "Skip ahead one week"}</button>
        </div>
      )}
    </div>
  );
}

const NEXT = [
  ["What Jordan writes back", "Unstuck, or still confused?", "#ffd23f"],
  ["How your message did", "Four goals for good feedback.", "#ff9fb6"],
  ["One week later", "Does the idea stick, or does the mistake come back?", "#c0aaff"],
];

/** Three ways to answer the same student, or the visitor's own words, and what each one does. No AI, so it's instant. */
export function ThreeReplies() {
  const still = useReducedMotion();
  const [picked, setPicked] = useState<number | null>(null);
  const [typing, setTyping] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [own, setOwn] = useState<Reaction | null>(null);
  /** Counts answers, so sending your own words twice plays the reaction again. */
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(timer);
  }, [typing, round]);
  const reply = picked === null ? null : picked === OWN ? own : REPLIES[picked];
  const say = (i: number, from?: Element | null) => {
    flyPlane(from, card.current?.querySelector("svg"));
    setPicked(i);
    setRound(round + 1);
    setTyping(!still);
    // On phones the reaction is below the replies, so bring it into view.
    if (window.innerWidth < 1024) card.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };
  const send = () => {
    if (!draft.trim()) return;
    setOwn(askJordan(draft));
    say(OWN, document.getElementById("own-reply"));
  };
  const shown = reply && !typing ? reply : null;

  return (
    <div className="grid items-stretch gap-x-12 gap-y-8 pt-9 lg:grid-cols-2">
      <div>
        <div className="sheet py-4!">
          <p className="text-soft">Jordan&apos;s line 3</p>
          <p className="hand-neat pt-1 text-2xl">dy/dx = 5(3x² + 1)⁴</p>
        </div>
        <p className="pt-6 pb-3 text-lg font-bold">What would you say?</p>
        <ul className="space-y-3">
          {REPLIES.map((r, i) => (
            <li key={r.say}>
              <button aria-pressed={picked === i} onClick={(e) => say(i, e.currentTarget)} className={`lift w-full rounded-2xl border-2 border-ink px-5 py-3.5 text-left text-lg leading-snug ${picked === i ? "bg-ink text-white" : "bg-white"}`}>{mathText(r.say)}</button>
            </li>
          ))}
          <li>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className={`rounded-2xl border-2 border-ink p-3 transition-colors ${picked === OWN ? "bg-ink text-white" : "bg-desk"}`}>
              <label htmlFor="own-reply" className="block px-2 pb-2 text-lg font-bold">Or type your own</label>
              <div className="flex items-end gap-2.5">
                <textarea id="own-reply" rows={2} maxLength={300} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} placeholder="What would you tell Jordan?" className="field min-w-0 grow resize-none text-ink" />
                <button className="btn shrink-0" disabled={!draft.trim()}>Send</button>
              </div>
            </form>
          </li>
        </ul>
      </div>
      <div ref={card} className="scroll-mt-28 low:scroll-mt-3 scroll-mb-6 pop-card flex min-h-[23rem] flex-col bg-white" aria-live="polite">
        <div className="flex items-end gap-4">
          <motion.span key={shown?.mood ?? "waiting"} initial={still ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}><Avatar name="Jordan" mood={shown?.mood ?? "neutral"} size={92} /></motion.span>
          <p className="mb-2 min-h-13 rounded-2xl rounded-bl-sm border-2 border-ink bg-mark px-4 py-2.5 text-lg leading-snug">
            {reply && typing ? <span className="flex h-7 items-center gap-1.5" aria-label="Jordan is thinking">{[0, 1, 2].map((d) => <span key={d} className="size-2.5 animate-bounce rounded-full bg-ink/60" style={{ animationDelay: `${d * 0.12}s` }} />)}</span> : shown ? shown.answer : "I'm done! Is it right?"}
          </p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {shown ? (
            <motion.div key={round} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <div className="flex items-center gap-3 pt-5 pb-4"><LiquidHeart met={shown.met.filter(Boolean).length} /><p className="text-lg leading-snug font-bold">{shown.after}</p></div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {Object.values(LABELS).map(([label], i) => <li key={label} className="flex items-center gap-3"><Tick ok={shown.met[i]} />{label}</li>)}
              </ul>
              {shown.tip && <p className="mt-4 rounded-xl bg-mark px-4 py-3"><b>Try this:</b> {shown.tip}</p>}
              <JordanLater stuck={shown.mood === "happy"} />
              {picked === OWN && <p className="pt-3 text-base text-soft">This one uses simple rules. When you practice, AI reads and coaches your feedback.</p>}
            </motion.div>
          ) : !reply && (
            <motion.div key="start" exit={{ opacity: 0 }} transition={{ duration: 0.1 }} className="my-auto pt-6">
              <p className="pb-4 text-lg font-bold">Pick a reply and you&apos;ll see:</p>
              <ol className="space-y-3">
                {NEXT.map(([title, text, color]) => (
                  <li key={title} className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-ink/35 px-4 py-3">
                    <span className="size-4 shrink-0 rounded-full" style={{ background: color }} />
                    <span className="leading-snug"><b className="block text-lg">{title}</b><span className="text-soft">{text}</span></span>
                  </li>
                ))}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
