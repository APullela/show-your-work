import Link from "next/link";

/** Practice with one student at a time, with a whole class, or on what was missed before. */
export function ModeSwitch({ mode }: { mode: "one" | "class" | "weak" }) {
  return (
    <nav aria-label="Practice mode" className="mb-7 inline-flex rounded-full border-2 border-ink bg-white p-1">
      {([["one", "/setup", "One student"], ["class", "/class", "Whole class"], ["weak", "/weak-spots", "Weak spots"]] as const).map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={mode === id ? "page" : undefined} className={`rounded-full px-2.5 py-2 text-base font-bold sm:px-5 sm:text-lg whitespace-nowrap transition-colors ${mode === id ? "bg-ink text-white" : "hover:bg-mark"}`}>{label}</Link>
      ))}
    </nav>
  );
}
