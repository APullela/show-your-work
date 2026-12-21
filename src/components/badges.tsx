import type { Badge } from "@/lib/report";
import { Sticker } from "./sticker";

export const LOOK: Record<Badge["id"], { color: string; icon: string }> = {
  first: { color: "#ffd23f", icon: "M12 4l2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z" },
  eye: { color: "#8ec5ff", icon: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z" },
  mind: { color: "#c0aaff", icon: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15.500h7v-1.600A6 6 0 0 0 12 3z" },
  coach: { color: "#ff9fb8", icon: "M12 20C5 15 3.500 11.500 3.500 8.800a4.300 4.300 0 0 1 8.500-1 4.300 4.300 0 0 1 8.500 1C20.500 11.500 19 15 12 20z" },
  clean: { color: "#7fdfae", icon: "M4.500 12.500l5 5L19.500 7" },
  class: { color: "#74ddd9", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19c0-3.500 2.500-5 5.500-5s5.500 1.500 5.500 5M15 14c3.500-.300 6.500 1.300 6.500 5" },
  streak: { color: "#ffab73", icon: "M13 2.500L5 13.500h6l-1 8 8-11h-6z" },
  fixer: { color: "#ffd23f", icon: "M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5M9 12.500l2.200 2.200L15.500 10" },
};

const LETTERS = ["#ff9fb8", "#ffd23f", "#7fdfae", "#c0aaff", "#ffab73", "#fff"];
const PINS = ["#e5484d", "#3346d3", "#0b9b6d", "#f5a524"];

/** Cut-paper letters, stapled up a little crooked, like the title on a classroom bulletin board. */
export function BoardTitle({ text }: { text: string }) {
  return (
    <h2 className="board-title">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {[...text].map((ch, i) => (
          <span key={i} style={{ color: LETTERS[i % LETTERS.length], rotate: `${[-7, 5, -3, 6, -5, 4][i % 6]}deg`, translate: `0 ${[0, -4, 2, -2, 3, -3][i % 6]}px` }}>{ch}</span>
        ))}
      </span>
    </h2>
  );
}

/** Badges pinned to a bulletin board. Earned ones are stickers that can be peeled off and stuck back. The rest are empty spots that show how far along the teacher is. */
export function Badges({ list }: { list: Badge[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4">
      {list.map((b, i) => {
        const got = b.have >= b.need;
        const icon = <svg viewBox="0 0 24 24" width={got ? 38 : 30} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={LOOK[b.id].icon} /></svg>;
        return (
          <li key={b.id} className="board-card flex flex-col items-center px-3 pt-6 pb-4 text-center" data-got={got ? "" : undefined} style={got ? { rotate: `${[-1.6, 1.2, -0.7, 1.5][i % 4]}deg` } : undefined}>
            {got && <span className="push-pin" style={{ "--pin": PINS[i % PINS.length] } as React.CSSProperties} aria-hidden />}
            {got ? <Sticker color={LOOK[b.id].color} tilt={[-6, 4, -3, 7][i % 4]}>{icon}</Sticker> : <span className="relative grid size-[88px] place-items-center rounded-full border-2 border-dashed border-soft text-soft" aria-hidden>
              {icon}
              {b.have > 0 && (
                <svg viewBox="0 0 88 88" className="absolute -inset-[2px] size-[88px] -rotate-90">
                  <circle cx="44" cy="44" r="42" fill="none" stroke={LOOK[b.id].color} strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.min(b.have / b.need, 1)} 1`} className="grow-ring" />
                </svg>
              )}
            </span>}
            <b className="block pt-3">{b.name}</b>
            <span className={`block text-base leading-snug ${got ? "" : "text-soft"}`}>{b.goal}</span>
            <span className="block pt-1 text-base font-bold">{got ? "Earned" : `${b.have} of ${b.need}`}</span>
          </li>
        );
      })}
    </ul>
  );
}
