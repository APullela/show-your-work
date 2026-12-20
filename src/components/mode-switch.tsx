import Link from "next/link";
import { FeatureIcon } from "./feature-icon";

/** Practice with one student at a time, with a whole class, or on what was missed before. */
export function ModeSwitch({ mode }: { mode: "one" | "class" | "weak" | "mine" | "live" | "warm" }) {
  return (
    <nav aria-label="Practice mode" className="mb-7 inline-flex rounded-full max-md:grid max-md:grid-cols-2 sm:max-md:grid-cols-3 max-md:rounded-3xl max-md:text-center border-2 border-ink bg-white p-1">
      {([["one", "/setup", "One student"], ["class", "/class", "Whole class"], ["mine", "/my-lesson", "My lesson"], ["weak", "/weak-spots", "Weak spots"], ["live", "/live", "Live round"], ["warm", "/warm-up", "Warm-up"]] as const).map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={mode === id ? "page" : undefined} className={`rounded-full px-2.5 py-2 text-base font-bold sm:px-5 sm:text-lg lg:flex lg:items-center lg:gap-2 lg:px-4 whitespace-nowrap transition-colors ${mode === id ? "bg-ink text-white" : "hover:bg-mark"}`}><FeatureIcon name={id} size={20} className="max-lg:hidden" />{label}</Link>
      ))}
    </nav>
  );
}
