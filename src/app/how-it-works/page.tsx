import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckDemo } from "@/components/check-demo";
import { checkTotals } from "@/lib/key-checks";
import { STUDY } from "@/lib/site";
import { getTeacher } from "@/lib/auth";
import seeds from "../../../data/seed-questions.json";
import classes from "../../../data/class-sets.json";

export const metadata: Metadata = { title: "How it works", description: "How every question gets checked before a teacher sees it, and how scoring works." };

const POINTS = [
  { points: 35, title: "The right line", text: "Checked against the saved key.", color: "#8ec5ff" },
  { points: 35, title: "The right idea", text: "Checked against the saved key. If you use your own words, AI checks that they mean the same thing.", color: "#ffab73" },
  { points: 30, title: "Your feedback", text: "Coached by AI on four goals, listed below.", color: "#7fdfae" },
];
const GOALS = ["Let the student do the thinking", "Point at the right step", "Ask a guiding question", "Keep a kind tone"];
const NEXT = [
  { title: "What you miss comes back", text: "Ideas and units you get wrong are picked more often. A few easy ones stay in the mix." },
  { title: "It gets harder", text: "First clear mistakes, then subtle ones, then right answers with wrong reasoning." },
  { title: "Some work is perfect", text: "Now and then nothing is wrong, so you don't start seeing mistakes that aren't there." },
];

export default async function HowItWorks() {
  const [teacher, checks] = await Promise.all([getTeacher(), checkTotals()]);
  const start = teacher ? "/setup" : "/today";
  return (
    <main>
      <section className="under-nav dots bg-[#c0aaff]"><Paper />
        <div className="wrap py-10 sm:py-14">
          <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">Can you trust the answer key?</h1>
          <p className="max-w-2xl pt-4 pb-10 text-lg">AI makes mistakes too, and not on purpose. So every question it writes has to pass a second AI check that never sees the answer.</p>
          <CheckDemo />
          {checks && <p className="mt-9 max-w-2xl rounded-2xl bg-white px-5 py-4 text-lg shadow-md"><b>On this site so far:</b> the second check has looked at {checks.looked.toLocaleString("en-US")} questions and classes written by AI, {checks.out ? `and thrown out ${checks.out.toLocaleString("en-US")}` : "and they all passed"}.</p>}
          <p className="max-w-2xl pt-9">The starter questions that come with the app get a quick check too, right before they&apos;re first shown. Teachers can report anything that still looks wrong, and a question reported by three teachers with accounts is hidden for everyone.</p>
        </div>
      </section>
      <section className="torn dots bg-mark"><Paper /><div className="wrap py-16 lg:py-20">
        <h2 className="text-4xl font-bold">70 of 100 points come from the answer key</h2>
        {/* The 100 points as one bar, so the split is easy to see at a glance */}
        <div aria-hidden className="rise-in hidden pt-8 md:block">
          <div className="grid grid-cols-[35fr_35fr_30fr] gap-1.5 overflow-hidden rounded-full border-2 border-ink bg-white p-1">
            {POINTS.map((p) => <span key={p.title} className="h-5 rounded-full" style={{ background: p.color }} />)}
          </div>
          <div className="grid grid-cols-[35fr_35fr_30fr] gap-1.5 px-1 pt-2 text-center font-bold">
            <span className="col-span-2 mx-2 rounded-b-xl border-2 border-t-0 border-ink pt-1 pb-0.5">From the answer key, saved ahead of time</span>
            <span className="mx-2 rounded-b-xl border-2 border-t-0 border-ink pt-1 pb-0.5">Coached by AI</span>
          </div>
        </div>
        <ul className="grid gap-5 pt-6 md:grid-cols-[35fr_35fr_30fr]">
          {POINTS.map((p) => (
            <li key={p.title} className="rounded-2xl p-5 shadow-md" style={{ background: p.color }}>
              <span className="font-display text-5xl font-extrabold">{p.points}</span>
              <h3 className="pt-2 text-xl font-bold">{p.title}</h3>
              <p className="pt-1">{p.text}</p>
            </li>
          ))}
        </ul>
        <h3 className="pt-10 text-2xl font-bold">The four feedback goals</h3>
        <ul className="flex flex-wrap gap-3 pt-4">{GOALS.map((g) => <li key={g} className="rounded-xl bg-white px-4 py-2.5 shadow-sm font-bold text-good">{g}</li>)}</ul>
        <h3 className="pt-10 text-2xl font-bold">One week later</h3>
        <p className="max-w-2xl pt-2 text-lg">When you skip ahead a week, those same goals decide what happens. If you guided the student, the idea sticks. If you handed over the answer or they never found the mistake, it comes back. It&apos;s a made-up week, so it never changes your score.</p>
      </div></section>
      <section className="torn dots bg-[#8ec5ff]"><Paper />
        <div className="wrap py-16 lg:py-20">
          <h2 className="text-4xl font-bold">How it picks your next student</h2>
          <ol className="grid gap-6 pt-9 md:grid-cols-3">
            {NEXT.map((n) => <li key={n.title} className="panel"><h3 className="text-2xl font-bold">{n.title}</h3><p className="pt-2">{n.text}</p></li>)}
          </ol>
        </div>
      </section>
      <div className="torn dots bg-mark"><Paper scene="school" /><div className="wrap max-w-5xl space-y-5 py-16 lg:py-20">
      <section className="panel sm:p-12">
        <h2 className="text-4xl font-bold">Why practice with wrong answers?</h2>
        <p className="pt-4 text-lg">In 2013, Philip Sadler and his colleagues tested 181 middle school science teachers and 9,556 of their students. The teachers gave the right answer to each question, and also guessed which wrong answer students would pick most. Where one wrong answer was popular, students gained much more if their teacher could name it.</p>
        <p className="pt-3 text-lg">That study was about science in middle school, and it didn&apos;t test this app. It&apos;s the reason this app has you practice finding the idea behind a mistake.</p>
        <a href={STUDY} target="_blank" rel="noreferrer" className="link mt-5 inline-block">Read about the study</a>
      </section>
      <section className="panel sm:p-12">
        <h2 className="text-4xl font-bold">It still works when the AI is busy</h2>
        <p className="pt-4 text-lg">{seeds.length} starter students and {classes.length} whole classes are built in, from grade 3 to all 42 AP courses, each with its own key. They were written by AI and haven&apos;t been reviewed by subject experts, so if something looks wrong, trust yourself and report it.</p>
        <Link href={start} className="btn mt-8 text-lg">Meet a student</Link>
      </section>
      </div></div>
    </main>
  );
}
