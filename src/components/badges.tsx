import type { Badge } from "@/lib/report";

const LOOK: Record<Badge["id"], { color: string; icon: string }> = {
  first: { color: "#ffd23f", icon: "M12 4l2.400 5 5.500.700-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.700z" },
  eye: { color: "#8ec5ff", icon: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z" },
  mind: { color: "#c0aaff", icon: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15.500h7v-1.600A6 6 0 0 0 12 3z" },
  coach: { color: "#ff9fb8", icon: "M12 20C5 15 3.500 11.500 3.500 8.800a4.300 4.300 0 0 1 8.500-1 4.300 4.300 0 0 1 8.500 1C20.500 11.500 19 15 12 20z" },
  clean: { color: "#7fdfae", icon: "M4.500 12.500l5 5L19.500 7" },
  class: { color: "#74ddd9", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19c0-3.500 2.500-5 5.500-5s5.500 1.500 5.500 5M15 14c3.500-.300 6.500 1.300 6.500 5" },
  streak: { color: "#ffab73", icon: "M13 2.500L5 13.500h6l-1 8 8-11h-6z" },
  fixer: { color: "#ffd23f", icon: "M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5M9 12.500l2.200 2.200L15.500 10" },
};

/** Earned badges are in color. The rest show how far along the teacher is. */
export function Badges({ list }: { list: Badge[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {list.map((b) => {
        const got = b.have >= b.need;
        return (
          <li key={b.id} className="rounded-2xl p-4 text-center" style={{ background: got ? LOOK[b.id].color : "var(--color-wash)" }}>
            <span className={`mx-auto grid size-14 place-items-center rounded-full ${got ? "pulse-once bg-white" : "bg-line text-soft"}`} aria-hidden>
              <svg viewBox="0 0 24 24" width="28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={LOOK[b.id].icon} /></svg>
            </span>
            <b className="block pt-3">{b.name}</b>
            <span className={`block text-base leading-snug ${got ? "" : "text-soft"}`}>{b.goal}</span>
            <span className="block pt-1 text-base font-bold">{got ? "Earned" : `${b.have} of ${b.need}`}</span>
          </li>
        );
      })}
    </ul>
  );
}
