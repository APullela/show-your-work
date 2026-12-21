import { Avatar } from "./avatar";

/** One student for each personality, as they'd appear in a yearbook */
const CLASS = [
  { name: "Jordan", personality: "Rushed", best: "Most likely to finish first", how: "Short lines. Skips words to be done.", sample: "x = 4. done", hand: "hand-quick" },
  { name: "Kaya", personality: "Overconfident", best: "Most likely to say \u201cobviously\u201d", how: "States it all as fact. Never doubts it.", sample: "Obviously it's 1/5.", hand: "hand-quick" },
  { name: "Maya", personality: "Anxious", best: "Most likely to ask if it's right", how: "Hedges, and hopes you'll say it's ok.", sample: "I think it's 1/5? I hope.", hand: "hand-neat" },
  { name: "Owen", personality: "Careful", best: "Most likely to show every step", how: "Neat, full sentences. The slip hides in the reasoning.", sample: "First I made the bottoms match.", hand: "hand-neat" },
  { name: "Priya", personality: "Chatty", best: "Most likely to tell you a story", how: "Friendly. Talks through the work with asides.", sample: "Ok so my cousin cut a pizza\u2026", hand: "hand-neat" },
];

/** A yearbook page of the five kinds of student. Pointing at a photo circles it in red grease pencil, like a contact sheet. */
export function Yearbook() {
  return (
    <div className="panel mt-9 sm:p-10">
      <p className="flex justify-between border-b-2 border-line pb-3 text-sm font-bold tracking-widest text-soft uppercase" aria-hidden><span>Picture day</span><span>Page 12</span></p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-10 pt-8 sm:grid-cols-3 lg:grid-cols-5">
        {CLASS.map((s) => (
          <li key={s.name} className="yearbook-entry text-center">
            <div className="yearbook-photo mx-auto w-fit">
              <Avatar name={s.name} size={128} mood="happy" photo />
              <svg className="grease-circle" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path pathLength={1} d="M54 4C82 4 97 24 96 51S74 97 47 96 3 76 4 49 26 5 60 7" />
              </svg>
            </div>
            <p className="pt-4 font-display text-xl leading-tight font-bold">{s.name}</p>
            <p className="text-sm font-bold tracking-wider text-soft uppercase">{s.personality}</p>
            <p className="pt-2 leading-snug italic">{s.best}</p>
            <p className="pt-1.5 text-base leading-snug text-soft">{s.how}</p>
            <p className={`${s.hand} pt-2 text-lg leading-snug text-[#3346d3]`}>&ldquo;{s.sample}&rdquo;</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
