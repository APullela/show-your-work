import { Avatar } from "./avatar";

const Line = ({ w, on = false }: { w: string; on?: boolean }) => <span className={`flex h-6 items-center rounded-md px-1.5 ${on ? "bg-desk" : ""}`}><span className={`h-1.5 rounded-full ${on ? "bg-ink" : "bg-ink/25"}`} style={{ width: w }} /></span>;

const Joining = (
  <span className="flex items-center gap-4">
    <span className="rounded-xl bg-ink px-4 py-2.5 font-mono text-2xl font-bold tracking-widest text-white">K7QX</span>
    <span className="flex -space-x-3">{["Maya", "Leo", "Priya"].map((n) => <span key={n} className="rounded-full border-2 border-white"><Avatar name={n} mood="happy" size={44} /></span>)}</span>
  </span>
);
const Phone = (
  <span className="flex h-32 w-20 flex-col justify-center rounded-2xl border-4 border-ink bg-white px-1.5"><Line w="85%" /><Line w="60%" /><Line w="90%" on /><Line w="50%" /></span>
);
const Results = (
  <span className="w-full max-w-56 space-y-2">
    {[["Line 1", 18], ["Line 2", 30], ["Line 3", 82]].map(([label, n]) => (
      <span key={label} className="flex items-center gap-3 text-base">
        <span className={`w-14 shrink-0 ${n === 82 ? "font-bold" : "text-soft"}`}>{label}</span>
        <span className="h-6 grow rounded-md bg-wash"><span className={`block h-full rounded-md ${n === 82 ? "bg-[#7fdfae]" : "bg-[#c9cadb]"}`} style={{ width: `${n}%` }} /></span>
      </span>
    ))}
  </span>
);

const STEPS = [
  { title: "Everyone joins", text: "They scan the code with their phone. No app and no account.", picture: Joining },
  { title: "They find the mistake", text: "Each person taps a line and says what they'd tell the student.", picture: Phone },
  { title: "The room finds out", text: "See what everyone picked, then talk about the best replies.", picture: Results },
];

/** How a live round goes, in three small pictures. */
export function LiveSteps() {
  return (
    <section className="pt-14">
      <h2 className="text-3xl font-bold">How it goes</h2>
      <ol className="grid gap-5 pt-6 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="panel bg-white">
            <span className="flex h-36 items-center justify-center" aria-hidden>{s.picture}</span>
            <h3 className="pt-4 text-xl font-bold">{i + 1}. {s.title}</h3>
            <p className="pt-1 text-lg leading-snug">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
