"use client";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Avatar } from "./avatar";
import { mathText } from "@/lib/math-text";

const WORK = ["The outside is something to the 5th.", "The inside is 3x² + 1.", "dy/dx = 5(3x² + 1)⁴", "Done!"];
const WRONG = 2;

/** Where the cover rests at first: far enough over that it hides the circled line. */
const REST = 84;
const OPEN = 12;

function Paper({ marked, answer = false }: { marked: boolean; answer?: boolean }) {
  return (
    // Jordan does calculus, so the work is on graph paper
    <div className={`sheet h-full ${marked ? "" : "shadow-none"}`} data-paper="graph">
      <div className="flex items-center gap-3 pb-3">
        <Avatar name="Jordan" size={44} />
        <p className="leading-tight"><b>Jordan</b><br /><span className="text-soft">{mathText("Find dy/dx if y = (3x² + 1)⁵")}</span></p>
      </div>
      <ol className="hand-quick text-[clamp(1.05rem,2.1vw,1.35rem)]">
        {WORK.map((line, i) => (
          <li key={line} className="relative flex min-h-14 items-center border-b-2 border-rule">
            <span className="absolute -left-9 font-sans text-base text-soft">{i + 1}</span>
            {marked && i === WRONG ? (
              <span className="rounded-[50%] border-[3px] border-pen px-4 py-1">{line}</span>
            ) : (
              <span className={marked ? "" : i === WRONG ? "px-[19px]" : ""}>{line}</span>
            )}
          </li>
        ))}
      </ol>
      <p className="min-h-20 pt-4 pl-[34%] font-sans leading-snug font-bold text-pen" aria-live={marked ? "polite" : undefined}>
        {answer && <span className="rise-soft block">Forgot the derivative of the inside: times 6x</span>}
      </p>
    </div>
  );
}

const keep = (v: number) => Math.min(100, Math.max(0, v));

/** Before and after: drag across the page to uncover the mistake. Motion values move it, so dragging never re-renders the papers. */
export function HeroSlider() {
  const reduced = useReducedMotion();
  const at = useMotionValue(96);
  /** How far the grip was from the pointer when it was picked up, so it never jumps. */
  const gap = useRef(0);
  const glide = useRef<AnimationPlaybackControls | null>(null);
  const pointer = useRef<number | null>(null);
  const intro = useRef<{ stop: () => void } | null>(null);
  const [shown, setShown] = useState(REST);
  /** Dragging only circles the line. What went wrong stays hidden until it's asked for, so visitors get to guess. */
  const [answer, setAnswer] = useState(false);
  const range = useRef<HTMLInputElement>(null);
  const clipPath = useMotionTemplate`inset(-40px ${useTransform(at, (v) => 100 - v)}% -40px -40px)`;
  const x = useTransform(at, (v) => `${v}%`);

  useEffect(() => {
    if (reduced) return at.set(REST);
    intro.current = animate(at, REST, { duration: 0.9, delay: 0.5, ease: [0.5, 0, 0.2, 1] });
    return () => intro.current?.stop();
  }, [reduced, at]);

  const follow = () => pointer.current !== null && at.set(keep(pointer.current + gap.current));
  const place = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { percent: ((e.clientX - box.left) / box.width) * 100, width: box.width };
  };

  function grab(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    intro.current?.stop();
    glide.current?.stop();
    const { percent, width } = place(e);
    pointer.current = percent;
    gap.current = at.get() - percent;
    // Pressed away from the grip: glide over to the pointer.
    if ((Math.abs(gap.current) / 100) * width > 30) {
      glide.current = animate(gap.current, 0, {
        duration: reduced ? 0 : 0.25,
        ease: "easeOut",
        onUpdate: (v) => {
          gap.current = v;
          follow();
        },
      });
    }
  }

  function drag(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current === null) return;
    pointer.current = place(e).percent;
    follow();
  }

  function reveal(byKeyboard: boolean) {
    intro.current?.stop();
    setAnswer(true);
    setShown(OPEN);
    animate(at, OPEN, { duration: reduced ? 0 : 0.7, ease: [0.5, 0, 0.2, 1] });
    // The button is about to go away, so the keyboard moves to the slider.
    if (byKeyboard) range.current?.focus({ preventScroll: true });
  }

  function drop() {
    if (pointer.current === null) return;
    const gliding = glide.current?.state === "running";
    setShown(Math.round(keep(pointer.current + (gliding ? 0 : gap.current))));
    // A quick tap lets go before the glide is over, so it keeps going to where the tap was.
    if (!gliding) pointer.current = null;
  }

  return (
    <figure>
      <div className="relative">
      <div
        onPointerDown={grab}
        onPointerMove={(e) => e.buttons > 0 && drag(e)}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="relative cursor-ew-resize touch-pan-y rounded-md select-none has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ink"
      >
        <Paper marked answer={answer} />
        <motion.div className="absolute inset-0 will-change-[clip-path]" style={{ clipPath }} aria-hidden>
          <Paper marked={false} />
        </motion.div>
        <motion.div className="pointer-events-none absolute inset-0 will-change-transform" style={{ x }}>
          <div className="absolute inset-y-0 left-0 w-1 -translate-x-1/2 bg-ink">
            <span className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 glow place-items-center rounded-full border-[3px] border-ink text-ink shadow-lg">
              <svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
              </svg>
            </span>
          </div>
        </motion.div>
        {/* For the keyboard and screen readers. The pointer is handled above. */}
        <input
          ref={range}
          type="range"
          min={0}
          max={100}
          value={shown}
          onChange={(e) => {
            const next = Number(e.target.value);
            intro.current?.stop();
            setShown(next);
            animate(at, next, { duration: reduced ? 0 : 0.15 });
          }}
          step={2}
          aria-label="Uncover the mistake in Jordan's work"
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
      </div>
      {!answer && (
        <button onClick={(e) => reveal(e.detail === 0)} className="btn btn-quiet absolute right-5 bottom-5 min-h-12! px-4! py-2! sm:right-7">
          <svg viewBox="0 0 24 24" width="20" className="mr-2" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          What went wrong?
        </button>
      )}
      </div>
      <figcaption className="pt-4 text-center font-bold">{answer ? "Drag to compare" : "Can you spot the mistake? Drag to check"}</figcaption>
    </figure>
  );
}
