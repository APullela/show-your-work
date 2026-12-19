import Link from "next/link";
import { HeroSlider } from "@/components/hero-slider";
import { Logo } from "@/components/nav";
import { getTeacher } from "@/lib/auth";

const ROUND = [
  { title: "Find the line", text: "A made-up student hands in work that's mostly right. Click the line where the thinking goes wrong, or say there's no mistake." },
  { title: "Name the misconception", text: "Say what the student misunderstands. The same wrong answer can come from very different ideas." },
  { title: "Write back", text: "Give the feedback you'd give a real student. They reply: good feedback gets them unstuck, and vague feedback leaves them confused." },
];

export default async function Home() {
  const teacher = await getTeacher();
  const start = teacher ? "/setup" : "/login";
  return (
    <>
      <div className="bg-desk">
        <header className="wrap flex h-18 items-center justify-between">
          <Logo />
          <Link href={teacher ? "/dashboard" : "/login"} className="link py-3">{teacher ? "My progress" : "Log in"}</Link>
        </header>
        <main className="wrap grid items-center gap-x-14 gap-y-10 pt-8 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-12 lg:pb-24">
          <div>
            <h1 className="text-[clamp(2.4rem,5.4vw,4rem)] font-extrabold">This student is wrong on purpose.</h1>
            <p className="max-w-[46ch] pt-5 text-xl">
              Practice spotting what students misunderstand, and what to say about it, before you&apos;re in front of a class.
            </p>
            <Link href={start} className="btn mt-8 px-8 text-lg">Start practicing</Link>
          </div>
          <HeroSlider />
        </main>
      </div>

      <section className="wrap py-16 lg:py-24">
        <h2 className="text-4xl font-bold">One round takes a few minutes</h2>
        <ol className="grid gap-10 pt-10 md:grid-cols-3">
          {ROUND.map((step, i) => (
            <li key={step.title}>
              <span className="grid size-12 place-items-center rounded-full bg-desk font-display text-xl font-bold" aria-hidden>{i + 1}</span>
              <h3 className="pt-4 text-2xl font-bold">{step.title}</h3>
              <p className="pt-2 text-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-ink text-white">
        <div className="wrap grid gap-10 py-16 md:grid-cols-2 lg:py-20">
          <h2 className="text-4xl font-bold">Your diagnosis is checked against an answer key. AI only coaches the feedback.</h2>
          <div className="space-y-4 text-lg">
            <p>Every question is saved with its answer key: which line is wrong, and why. That&apos;s what your diagnosis is scored against.</p>
            <p>The misconceptions you miss come back more often, and the mistakes get harder to see as you improve.</p>
            <Link href={start} className="btn mt-4 bg-desk text-ink hover:not-disabled:bg-mark">Try a round</Link>
          </div>
        </div>
      </section>
      <footer className="wrap py-8 text-base text-soft">
        Students and their work are fictional. AP® is a trademark of the College Board, which isn&apos;t affiliated with this project.
      </footer>
    </>
  );
}
