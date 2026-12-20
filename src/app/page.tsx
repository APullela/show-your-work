import { Paper } from "@/components/paper";
import { cookies } from "next/headers";
import Link from "next/link";
import { AccountPrompt } from "@/components/account-prompt";
import { Avatar } from "@/components/avatar";
import { MagneticLink } from "@/components/effects";
import { CountIn } from "@/components/count-in";
import { STUDY } from "@/lib/site";
import { ClassTeaser } from "@/components/class-teaser";
import { Doodles } from "@/components/doodles";
import { Logo3D } from "@/components/logo-3d";
import { FlipBook } from "@/components/flip-book";
import { HeroSlider } from "@/components/hero-slider";
import { PopOut } from "@/components/pop-out";
import { MoreWays } from "@/components/more-ways";
import { ThreeReplies } from "@/components/three-replies";
import { PaperRing } from "@/components/paper-ring";
import { getTeacher } from "@/lib/auth";
import { courses, getCourse, unitName } from "@/lib/courses";
import { CATEGORY_COLOR } from "@/lib/looks";
import seeds from "../../data/seed-questions.json";

const ROUND = [
  { title: "Find the line", text: "A made-up student hands in work that's mostly right. Click the line where the thinking goes wrong, or say there's no mistake." },
  { title: "Name the misconception", text: "Say what the student misunderstands. The same wrong answer can come from very different ideas." },
  { title: "Write back", text: "Give the feedback you'd give a real student. They reply: good feedback gets them unstuck, and vague feedback leaves them confused." },
];

const ON_RING = ["Priya", "Kai", "Andre", "Isaac", "Marcus", "Pablo", "Felix", "Finn", "Max", "Troy"];
const papers = ON_RING.map((name) => {
  const q = seeds.find((s) => s.studentName === name)!;
  const course = getCourse(q.courseId)!;
  return { name, course: course.name, line: q.lines[q.wrongLine!].trim(), color: CATEGORY_COLOR[course.category], code: q.courseId.includes("computer-science") };
});

const PICTURES = [
  <div key="line" className="w-full space-y-3 rounded-lg bg-white p-5 shadow-md">
    {[70, 88, 60, 76].map((w, i) => <div key={w} className={`rounded px-2 py-2.5 ${i === 2 ? "highlight bg-desk" : ""}`}><div className="h-2 rounded bg-ink/70" style={{ width: `${w}%` }} /></div>)}
  </div>,
  <div key="name" className="w-full space-y-3 text-base font-bold">
    {["Forgets the chain rule", "Mixes up two rules", "Drops a minus sign"].map((t, i) => <p key={t} className={`rounded-xl px-4 py-2.5 shadow-sm ${i === 0 ? "bg-ink text-white" : "bg-white"}`}>{t}</p>)}
  </div>,
  <div key="reply" className="flex w-full items-end gap-3">
    <Avatar name="Jordan" mood="happy" size={76} />
    <p className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-lg shadow-md">Oh wait. I forgot the 6x.</p>
  </div>,
];

// Only math and science: some history misconceptions are too serious for a lively banner.
const THOUGHTS = seeds
  .filter((s) => s.misconception && s.misconception.length < 62 && ["Sciences", "Math and Computer Science"].includes(getCourse(s.courseId)!.category))
  .filter((_, i) => i % 5 === 0)
  .map((s) => s.misconception!)
  .slice(0, 12);

/** Sample notebook pages, with the kind of feedback that gets a student unstuck. */
const WROTE: [name: string, feedback: string][] = [
  ["Kai", "You know exactly what the antibiotic does. Look at line 2 again. Could a few of the bacteria have been different before it arrived?"],
  ["Andre", "You picked the right method. Try it on paper: which letters do you get from 0, 2? Count them."],
  ["Max", "Your carbon path is clear. In line 3, where does a rabbit’s body heat go? Can a plant use it again?"],
];
const SAMPLE = WROTE.map(([name, feedback]) => {
  const q = seeds.find((s) => s.studentName === name)!;
  const course = getCourse(q.courseId)!;
  return {
    id: name, at: new Date(0), courseId: q.courseId, unitNumber: q.unitNumber, misconception: q.misconception!, students: [name], prompt: q.prompt,
    line: q.lines[q.wrongLine!].trim(), lineNumber: q.wrongLine! + 1, correction: q.correction, explanation: q.explanation, feedback, goals: 4, times: 1,
    course: course.name, context: `${course.name} · ${unitName(course, q.unitNumber)}`, isCode: q.courseId.includes("computer-science"),
  };
});

export default async function Home() {
  const teacher = await getTeacher();
  const known = (await cookies()).has("has_account");
  const start = teacher ? "/setup" : "/login";
  return (
    <>
      {(!teacher || teacher.isGuest) && <AccountPrompt isGuest={Boolean(teacher)} known={known} />}
      <main>
      <section className="dots overflow-clip bg-desk pt-22"><Paper />
        <Doodles />
        <div className="wrap relative grid items-center gap-x-14 gap-y-10 pt-8 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-10 lg:pb-20">
          <div>
            <h1 className="text-[clamp(2.4rem,5.4vw,4rem)] font-extrabold" aria-label="This student is wrong on purpose.">
              {["This student", "is wrong", "on purpose."].map((t, i) => <span key={t} className="mask" aria-hidden><span style={{ animationDelay: `${i * 0.09}s` }}>{i === 2 ? <span className="marker">{t}</span> : t}</span></span>)}
            </h1>
            <p className="max-w-[46ch] pt-5 text-xl">
              Practice spotting what students misunderstand, and what to say about it, before you&apos;re in front of a class.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-8"><MagneticLink href={start} className="glow px-9 text-lg">Start practicing</MagneticLink>{!teacher && <Link href="/today" className="btn btn-quiet text-lg">Try one, no account</Link>}</div>
          </div>
          <HeroSlider />
        </div>
      </section>

      <section className="dots border-t-2 border-ink bg-[#c0aaff]"><Paper />
        <div className="wrap py-16 lg:py-20">
          <h2 className="text-4xl font-bold">Your words change what happens next</h2>
          <p className="pt-3 text-lg">Jordan forgot the derivative of the inside. Pick a reply, or type your own.</p>
          <ThreeReplies />
        </div>
      </section>

      <section className="dots overflow-clip border-t-2 border-ink bg-[#8ec5ff]"><Paper />
        <div className="wrap py-16 lg:py-20">
          <PopOut>
            <h2 className="text-4xl font-bold">What&apos;s inside every question</h2>
            <p className="pt-3 text-lg">Scroll to pop the paper apart, then pick a layer.</p>
          </PopOut>
        </div>
      </section>

      <section className="dots border-t-2 border-ink bg-mark"><Paper /><div className="wrap py-16 lg:py-20">
        <h2 className="text-4xl font-bold">One round takes a few minutes</h2>
        <ol className="stack pt-9">
          {ROUND.map((step, i) => (
            <li key={step.title} className="pop-card grid items-center gap-x-14 gap-y-6 sm:p-10 md:grid-cols-2" style={{ background: ["#8ec5ff", "#ffab73", "#7fdfae"][i], "--i": i } as React.CSSProperties}>
              <div>
                <p className="grid size-11 place-items-center rounded-full bg-ink font-display text-xl font-bold text-white" aria-hidden>{i + 1}</p>
                <h3 className="pt-4 text-3xl font-bold sm:text-4xl">{step.title}</h3>
                <p className="pt-3 text-lg">{step.text}</p>
              </div>
              <div className="mx-auto flex min-h-44 w-full max-w-md items-center" aria-hidden>{PICTURES[i]}</div>
            </li>
          ))}
        </ol>
        <p className="pt-12"><Link href="/sample-report" className="btn btn-quiet">See a sample score report</Link></p>
      </div></section>

      <section className="dots border-t-2 border-ink bg-[#ff9fb8]"><Paper />
        <div className="wrap grid items-center gap-x-14 gap-y-10 py-16 md:grid-cols-2 lg:py-20">
          <div>
            <h2 className="text-4xl font-bold">Then take on a whole class</h2>
            <p className="pt-4 text-lg">Five students answer the same question, and some of them share one wrong idea. Find them, and help them all with one message.</p>
            <Link href={teacher ? "/class" : "/login"} className="btn btn-quiet mt-6">See the classes</Link>
          </div>
          <ClassTeaser />
        </div>
      </section>

      <section className="dots border-t-2 border-ink bg-mark"><Paper />
        <div className="wrap py-16 lg:py-20">
          <h2 className="text-4xl font-bold">More ways to practice</h2>
          <MoreWays />
        </div>
      </section>

      <section className="dots overflow-clip bg-ink py-16 text-white lg:py-20"><Paper />
        <div className="wrap pb-8 text-center">
          <h2 className="text-4xl font-bold">Every mistake has a reason</h2>
          <p className="pt-3 text-lg">Find it in {courses.length} courses, from grade 3 to AP. Drag to spin.</p>
        </div>
        <PaperRing papers={papers} />
      </section>

      <section className="dots bg-mark"><Paper />
        <div className="wrap grid items-center gap-x-14 gap-y-8 py-14 md:grid-cols-[auto_1fr] lg:py-16">
          <dl className="flex gap-9 md:flex-col md:gap-3">
            <div><dt className="text-lg">Teachers</dt><dd className="font-display text-6xl leading-none font-extrabold sm:text-7xl"><CountIn to={181} /></dd></div>
            <div><dt className="text-lg">Students</dt><dd className="font-display text-6xl leading-none font-extrabold sm:text-7xl"><CountIn to={9556} /></dd></div>
          </dl>
          <div>
            <h2 className="text-4xl font-bold">Students learn more when teachers know the wrong answers</h2>
            <p className="pt-4 text-lg">A 2013 study looked at middle school science classes. On questions with a popular wrong answer, students gained much more when their teacher knew that wrong answer, and not only the right one.</p>
            <a href={STUDY} target="_blank" rel="noreferrer" className="link mt-5 inline-block">Read about the study</a>
          </div>
        </div>
      </section>

      <section className="dots overflow-clip border-t-2 border-ink bg-[#7fdfae]"><Paper />
        <div className="wrap py-16 lg:py-20">
          <div className="pb-9 md:max-w-2xl">
            <h2 className="text-4xl font-bold">Every mistake you meet goes in your notebook</h2>
            <p className="pt-3 text-lg">Each page keeps the student&apos;s line, what&apos;s right and what you wrote back. Print it and take it to your real class.</p>
          </div>
          <FlipBook pages={SAMPLE} sample />
        </div>
      </section>

      <section className="dots border-t-2 border-ink bg-desk"><Paper />
        <div className="wrap grid items-center gap-x-14 gap-y-12 py-16 md:grid-cols-2 lg:py-20">
          <div>
            <h2 className="text-4xl font-bold">Your diagnosis is checked against an answer key. AI only coaches the feedback.</h2>
            <p className="pt-5 text-lg">Every question is saved with its answer key: which line is wrong, and why. That&apos;s what your diagnosis is scored against.</p>
            <p className="pt-4 text-lg">The misconceptions you miss come back more often, and the mistakes get harder to see as you improve. Your weak spots page keeps each one until you&apos;ve fixed it.</p>
            <div className="flex flex-wrap gap-3 pt-7"><Link href={start} className="btn">Try a round</Link><Link href="/how-it-works" className="btn btn-quiet">See how it&apos;s checked</Link></div>
          </div>
          <div>
            <div className="flex justify-center"><Logo3D width={270} /></div>
            <p className="pt-8 text-center font-bold">Grab the books and spin them</p>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y-2 border-ink bg-white py-3" aria-hidden>
        <div className="ticker">
          {[...THOUGHTS, ...THOUGHTS].map((t, i) => <span key={i} className="flex items-center gap-3 pr-9 text-lg font-bold whitespace-nowrap"><span className="grid size-7 place-items-center rounded-full bg-pen text-white"><svg viewBox="0 0 24 24" width="14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></span>{t}</span>)}
        </div>
      </div>
      </main>
      <footer className="wrap py-8 text-base text-soft">
        Students and their work are fictional. AP® is a trademark of the College Board, which isn&apos;t affiliated with this project. <Link href="/how-it-works" className="link ml-2">How it works</Link> <Link href="/credits" className="link ml-2">Credits</Link>
      </footer>
    </>
  );
}
