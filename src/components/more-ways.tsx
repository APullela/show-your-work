"use client";
import { motion, useInView } from "motion/react";
import { useStill } from "@/lib/use-still";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";

const QUESTION = "Why does ice float on water?";

/** Types a question out once it's on screen. */
function Typed() {
  const still = useStill();
  const box = useRef<HTMLParagraphElement>(null);
  const seen = useInView(box, { once: true, amount: 0.8 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen || still || n >= QUESTION.length) return;
    const timer = setTimeout(() => setN(n + 1), 45);
    return () => clearTimeout(timer);
  }, [seen, still, n]);
  return (
    <div className="sheet w-full max-w-sm py-5!">
      <p ref={box} className="min-h-7 text-lg leading-snug font-bold">{still ? QUESTION : QUESTION.slice(0, n)}</p>
      <motion.p initial={false} animate={{ opacity: still || n >= QUESTION.length ? 1 : 0 }} transition={{ delay: 0.4 }} className="hand-neat pt-3 text-xl leading-snug">Ice floats because it weighs less than water.</motion.p>
    </div>
  );
}

const CARDS: { href: string; title: string; text: string; color: string; picture: React.ReactNode; wide?: boolean; full?: boolean }[] = [
  {
    href: "/live", title: "Play it with a whole room", text: "One big screen, and everyone answers on their phone. No accounts needed to join.", color: "#ffab73", wide: true,
    picture: (
      <div className="flex items-end gap-3">
        <span className="grid h-24 w-36 place-items-center rounded-xl border-2 border-ink bg-white font-mono text-3xl font-bold tracking-widest">K7QX</span>
        {["Maya", "Owen"].map((n, i) => <span key={n} className={`grid h-19 w-11 place-items-center rounded-lg border-2 border-ink bg-mark transition-transform duration-300 ${i ? "group-hover:-translate-y-3 delay-75" : "group-hover:-translate-y-2"}`}><Avatar name={n} size={32} mood="happy" /></span>)}
      </div>
    ),
  },
  {
    href: "/setup", title: "Say it out loud", text: "Talk to the student, and they talk back.", color: "#ff9fb8",
    picture: (
      <div className="flex items-center gap-4">
        <Avatar name="Maya" size={72} mood="happy" />
        <span className="flex h-16 items-center gap-1.5">{[0.35, 0.7, 1, 0.55, 0.85, 0.4, 0.65].map((h, i) => <span key={i} className="sound-bar w-2 rounded-full bg-ink" style={{ height: `${h * 100}%`, animationDelay: `${i * 0.11}s` }} />)}</span>
      </div>
    ),
  },
  {
    href: "/today", title: "One student a day", text: "Every teacher gets the same one. See which line fooled everyone else.", color: "#ffd23f",
    picture: (
      <div className="w-full max-w-60 space-y-2">
        {[18, 62, 12, 8].map((w, i) => <span key={w} className="block h-5 rounded-md bg-white"><span className={`grow-line block h-full origin-left rounded-md ${i === 1 ? "bg-[#2fae7b]" : "bg-ink/35"}`} style={{ width: `${w}%`, animationDelay: `${0.2 + i * 0.1}s` }} /></span>)}
      </div>
    ),
  },
  { href: "/my-lesson", title: "Bring your own lesson", text: "Paste a question you're about to teach. A made-up student gets it wrong before your class does.", color: "#8ec5ff", wide: true, picture: <Typed /> },
  {
    href: "/mistakes", title: "Look up the mistakes to expect", text: "Teaching a unit soon? Search what students often get wrong in every unit of 48 courses, from grade 3 to AP.", color: "#c0aaff", wide: true,
    picture: (
      <div className="flex w-full max-w-2xl flex-wrap justify-center gap-2.5">
        {["Thinks heavy objects always sink", "Confuses weather with climate", "Treats correlation as proof of cause"].map((m, i) => (
          <span key={m} className={`rounded-full border-2 border-ink bg-white px-4 py-1.5 font-bold transition-transform duration-300 ${i % 2 ? "group-hover:rotate-2" : "group-hover:-rotate-2"}`}>{m}</span>
        ))}
      </div>
    ),
  },
  {
    href: "/worksheet", title: "Take it to your real class", text: "Print the students you've helped as a “find the mistake” worksheet, with an answer key.", color: "#7fdfae",
    picture: (
      <div className="relative h-36 w-64">
        {["-rotate-6 left-0", "rotate-3 left-24"].map((place, i) => (
          <div key={place} className={`absolute top-1 w-36 rounded-md bg-white p-3 shadow-lg transition-transform duration-300 group-hover:-translate-y-2 ${place}`}>
            <b className="text-sm">{i ? "Answer key" : "Find the mistake"}</b>
            {[80, 95, 60, 88].map((w, n) => <span key={w} className={`mt-2 block h-1.5 rounded ${i && n === 1 ? "bg-[#2fae7b]" : "bg-ink/30"}`} style={{ width: `${w}%` }} />)}
          </div>
        ))}
      </div>
    ),
  },
  {
    href: "/warm-up", title: "Warm up in 60 seconds", text: "Read a wrong line, pick the idea behind it, and beat your best. No account needed.", color: "#8ec5ff", full: true,
    picture: (
      <div className="w-full max-w-md">
        <span className="block h-5 overflow-hidden rounded-full border-2 border-ink bg-white"><span className="grow-line block h-full w-3/4 origin-left bg-ink" /></span>
        <span className="mt-4 block rounded-xl bg-white px-5 py-3 hand-quick text-center text-3xl">1/2 + 1/3 = 2/5</span>
        <span className="mt-3 grid grid-cols-2 gap-2.5">{["Forgets to simplify", "Adds the bottoms too"].map((t, i) => <span key={t} className={`grid place-items-center rounded-xl border-2 border-ink px-3 py-2 text-center font-bold leading-tight ${i ? "bg-[#7fdfae]" : "bg-white"}`}>{t}</span>)}</span>
      </div>
    ),
  },
];

/** Seven more things to try, each with a small picture of itself. */
export function MoreWays() {
  return (
    <ul className="grid gap-5 pt-10 md:grid-cols-5">
      {CARDS.map((c) => (
        <li key={c.title} className={`rise-in ${c.full ? "md:col-span-5" : c.wide ? "md:col-span-3" : "md:col-span-2"}`}>
          <Link href={c.href} className={`group flex h-full flex-col gap-6 rounded-3xl border-2 border-ink lift raised p-6 sm:p-7 ${c.full ? "md:flex-row-reverse md:items-center md:justify-between md:gap-10" : ""}`} style={{ background: c.color }}>
            <span className={`flex items-center justify-center ${c.full ? "md:w-80 md:shrink-0 lg:w-96" : "min-h-40"}`} aria-hidden>{c.picture}</span>
            <span><b className="block font-display text-2xl">{c.title}</b><span className="block pt-1 text-lg leading-snug">{c.text}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
