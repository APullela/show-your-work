import Link from "next/link";

/** Practice with one student at a time, or with a whole class. */
export function ModeSwitch({ mode }: { mode: "one" | "class" }) {
  return (
    <nav aria-label="Practice mode" className="mb-7 inline-flex gap-1 rounded-full border-2 border-ink bg-white p-1">
      {([["one", "/setup", "One student"], ["class", "/class", "Whole class"]] as const).map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={mode === id ? "page" : undefined} className={`rounded-full px-5 py-2 font-bold whitespace-nowrap transition-colors ${mode === id ? "bg-ink text-white" : "hover:bg-mark"}`}>{label}</Link>
      ))}
    </nav>
  );
}
