import { Paper } from "@/components/paper";
import { NAME } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Credits", description: `Who and what helped make ${NAME}.` };

/** groups: what it inspired, by where in the app it is */
type Credit = { name: string; url?: string; what: string; groups?: [string, string[]][] };

/** "a, b and c", starting with a capital letter */
const sentence = (items: string[]) => {
  const text = items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
};

// After changing this page, run `npm run credits:pdf` to update the download.
const SECTIONS: { title: string; color: string; items: Credit[] }[] = [
  {
    title: "Made by",
    color: "#ffd23f",
    items: [
      { name: "APullela", url: "https://github.com/APullela", what: "Idea, direction and project lead. Made for a hackathon, in the AI + Education track." },
      { name: "Claude, by Anthropic", url: "https://claude.com/claude-code", what: "Wrote the code, the design, the misconception lists, the starter questions and the whole-class sets, using Claude Opus 5.5 in Claude Code." },
    ],
  },
  {
    title: "AI inside the app",
    color: "#c0aaff",
    items: [
      { name: "Groq", url: "https://groq.com", what: "The API that runs the AI models below. It's used for new questions, feedback coaching and student replies." },
      { name: "gpt-oss-120b and gpt-oss-20b, by OpenAI", url: "https://openai.com/open-models", what: "Open-weight models, run through Groq." },
      { name: "Qwen 3.8 27B, by Alibaba Cloud's Qwen team", url: "https://qwen.ai", what: "A backup model, run through Groq." },
      { name: "Claude API, by Anthropic", url: "https://platform.claude.com", what: "Supported as an option. The app uses it in place of Groq if a Claude key is added." },
    ],
  },
  {
    title: "Hosting",
    color: "#74ddd9",
    items: [
      { name: "Vercel", url: "https://vercel.com", what: "Puts the website online." },
      { name: "Neon", url: "https://neon.com", what: "The database that saves accounts and scores." },
    ],
  },
  {
    title: "Course information",
    color: "#8ec5ff",
    items: [
      { name: "College Board", url: "https://apstudents.collegeboard.org/courses", what: "Course names, unit titles and exam weights come from its public AP course pages, retrieved December 19, 2026." },
    ],
  },
  {
    title: "Fonts",
    color: "#ff9fb8",
    items: [
      { name: "Atkinson Hyperlegible Next and Mono", url: "https://www.brailleinstitute.org/freefont/", what: "By the Braille Institute, designed to be easy to read. SIL Open Font License." },
      { name: "Gabarito", url: "https://fonts.google.com/specimen/Gabarito", what: "By Naipe Foundry. Used for headings. SIL Open Font License." },
      { name: "Kalam", url: "https://fonts.google.com/specimen/Kalam", what: "By Indian Type Foundry. Student handwriting. SIL Open Font License." },
      { name: "Patrick Hand", url: "https://fonts.google.com/specimen/Patrick+Hand", what: "By Patrick Wagesreiter. Student handwriting. SIL Open Font License." },
    ],
  },
  {
    title: "Software and inspiration",
    color: "#7fdfae",
    items: [
      { name: "Next.js and React", url: "https://nextjs.org", what: "The website itself. By Vercel and Meta. MIT License." },
      { name: "Tailwind CSS", url: "https://tailwindcss.com", what: "Styling. MIT License." },
      { name: "Matter.js", url: "https://brm.io/matter-js/", what: "The physics for the pile of notes on the front page. By Liam Brummitt. MIT License." },
      { name: "ReactDrops", url: "https://reactdrops.dev", what: "Inspired the glossy buttons and the 3D logo. The code for both was written for this app." },
      { name: "React Bits Pro", url: "https://pro.reactbits.dev", what: "Inspired the touches below. The code for all of them was written for this app.", groups: [
        ["Across the app", ["the cut-paper backgrounds", "the click sparks", "the pencil that draws while a page loads", "the apple for the teacher", "the boxes you type an email code into"]],
        ["On the front page", ["the stacking cards", "the pop-up letters", "the pile of falling notes", "the crumpled paper"]],
        ["While you practice", ["the course folders with a worksheet inside", "the dated photo of today's student", "the grading pile", "the ink that writes out each student's paper", "the keys beside each line", "the paper plane that carries your feedback", "the eraser crumbs", "your signed note", "the gold star", "the pencil that writes while a student answers", "the notebook-paper replies", "the sticky-note tips", "the scratch-off quiz ticket"]],
        ["On your reports", ["the score chart that a colored pencil plots", "the numbers that roll in like an odometer", "the peel-off badges on a bulletin board", "the paper plane that carries an emailed report", "the printed exit ticket", "the signed, sealed report"]],
        ["Elsewhere", ["the notebook's turning pages", "the yearbook page"]],
      ] },
      { name: "qrcode", url: "https://github.com/soldair/node-qrcode", what: "The code to scan in a live round. MIT License." },
      { name: "Motion", url: "https://motion.dev", what: "Animation. MIT License." },
      { name: "Better Auth and node-rs/argon2", url: "https://better-auth.com", what: "Secure login and password hashing. MIT License." },
      { name: "PostgreSQL, PGlite, node-postgres and Drizzle ORM", url: "https://www.postgresql.org", what: "Saving accounts and scores. PostgreSQL, Apache 2.0 and MIT Licenses." },
      { name: "Zod", url: "https://zod.dev", what: "Checking data. MIT License." },
      { name: "Anthropic TypeScript SDK", url: "https://github.com/anthropics/anthropic-sdk-typescript", what: "Connecting to the Claude API. Apache 2.0 License." },
      { name: "TypeScript, ESLint, tsx and Puppeteer", url: "https://www.typescriptlang.org", what: "Building and testing. Apache 2.0 and MIT Licenses." },
    ],
  },
];

const NOTES = [
  "AP® and Advanced Placement® are trademarks registered by the College Board, which isn't affiliated with this project and doesn't endorse it.",
  "No AP Classroom material or College Board practice questions were used. The unit summaries are short paraphrases written for this app.",
  "Every student is made up. Their names, work and replies don't come from real people.",
  "The starter questions and misconception lists were written by AI and haven't been reviewed by subject experts. If something looks wrong, trust your own knowledge.",
  "Diagnosis is scored against a saved answer key. AI judges only the written feedback, and whether a misconception in your own words matches the key.",
  "The logo was supplied by APullela. The student portraits and icons were drawn in code for this app.",
];

export default function Credits() {
  return (
    <>
      <main>
        <div className="under-nav dots bg-desk"><Paper />
          <div className="wrap flex flex-wrap items-end justify-between gap-x-8 gap-y-6 py-10 sm:py-14 print:py-6">
            <div>
              <h1 className="text-5xl font-bold">Credits</h1>
              <p className="max-w-[50ch] pt-3 text-lg">The people, companies and open-source projects behind {NAME}. Thank you to all of them.</p>
            </div>
            <div className="no-print flex items-end gap-6">
              <p aria-hidden className="hidden rotate-3 rounded-sm bg-[#fff6b8] px-4 pt-3 pb-3 shadow-[-4px_8px_14px_-6px_rgb(28_29_59/0.35)] lg:block">
                <span className="hand-quick block text-2xl text-pen">Thank you!</span>
                <svg viewBox="0 0 120 28" width="96" height="22" className="overflow-visible"><path pathLength={1} className="draw-on" d="M4 18c18-10 30 8 48-2s28-12 40-2 20 4 24-6" fill="none" stroke="#d6283b" strokeWidth="3" strokeLinecap="round" /></svg>
              </p>
              <a href="/show-your-work-credits.pdf" download className="btn glow">Download as PDF</a>
            </div>
          </div>
        </div>
        <div className="dots bg-mark print:bg-white print:bg-none"><Paper scene="school" /><div className="wrap space-y-5 py-10 print:space-y-7 print:py-7">
          {SECTIONS.map((s) => (
            <section key={s.title} className="panel grid gap-x-10 gap-y-5 md:grid-cols-[15rem_1fr]">
              <h2 className="self-start rounded-2xl px-5 py-4 text-2xl font-bold" style={{ background: s.color }}>{s.title}</h2>
              <ul className="divide-y-2 divide-line">
                {s.items.map((c) => (
                  <li key={c.name} className="py-4 first:pt-0 md:first:pt-3 print:py-2">
                    {c.url ? <a href={c.url} className="link" target="_blank" rel="noreferrer">{c.name}</a> : <b>{c.name}</b>}
                    <p className="pt-1 text-soft">{c.what}</p>
                    {c.groups?.map(([where, things]) => <p key={where} className="pt-2 text-soft"><b className="text-ink">{where}.</b> {sentence(things)}</p>)}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="panel grid gap-x-10 gap-y-5 md:grid-cols-[15rem_1fr]">
            <h2 className="self-start rounded-2xl bg-[#ffab73] px-5 py-4 text-2xl font-bold">Notes</h2>
            <ul className="list-disc space-y-3 pl-5 md:pt-3">{NOTES.map((n) => <li key={n}>{n}</li>)}</ul>
          </section>
        </div></div>
      </main>
    </>
  );
}
