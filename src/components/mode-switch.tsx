import Link from "next/link";

/** Practice with one student at a time, with a whole class, or on what was missed before. */
export function ModeSwitch({ mode }: { mode: "one" | "class" | "weak" | "mine" | "live" }) {
  return (
    <nav aria-label="Practice mode" className="mb-7 inline-flex rounded-full max-sm:grid max-sm:grid-cols-2 max-sm:rounded-3xl max-sm:text-center border-2 border-ink bg-white p-1">
      {([["one", "/setup", "One student"], ["class", "/class", "Whole class"], ["mine", "/my-lesson", "My lesson"], ["weak", "/weak-spots", "Weak spots"], ["live", "/live", "Live round"]] as const).map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={mode === id ? "page" : undefined} className={`rounded-full max-sm:last:col-span-2 px-2.5 py-2 text-base font-bold sm:px-5 sm:text-lg whitespace-nowrap transition-colors ${mode === id ? "bg-ink text-white" : "hover:bg-mark"}`}>{label}</Link>
      ))}
    </nav>
  );
}
