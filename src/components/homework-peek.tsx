import { Avatar } from "./avatar";

/** A sheet of homework on the login page, with a red pen circle that draws itself around the wrong line. */
export function HomeworkPeek() {
  return (
    <div aria-hidden className="sheet relative hidden w-80 -rotate-3 pb-12! lg:block">
      <div className="flex items-start gap-3">
        <Avatar name="Ava" size={44} />
        <p className="leading-snug"><span className="block text-sm text-soft">Ava</span><b>Find the area of a circle with radius 3.</b></p>
      </div>
      <ol className="hand-neat space-y-1 pt-3 text-xl">
        <li className="border-b-2 border-rule pb-1">A = πr²</li>
        <li className="border-b-2 border-rule pb-1">
          <span className="relative inline-block">A = π · 3 · 2
          <svg viewBox="0 0 200 50" preserveAspectRatio="none" className="pointer-events-none absolute -top-2 -left-3 h-[calc(100%+0.9rem)] w-[calc(100%+1.6rem)] overflow-visible">
            <path pathLength={1} className="draw-on" d="M18 30 C 14 8, 120 2, 176 12 S 196 42, 120 46 S 6 44, 22 22" fill="none" stroke="#d6283b" strokeWidth="3" strokeLinecap="round" />
          </svg>
          </span>
        </li>
        <li className="border-b-2 border-rule pb-1">A = 6π</li>
      </ol>
      <p className="hand-quick fade-late pt-2 text-lg leading-snug text-pen">r² is 3 × 3, not 3 × 2</p>
    </div>
  );
}
