"use client";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Avatar } from "./avatar";
import { mathText } from "@/lib/math-text";

const WORK = ["The outside is something to the 5th.", "The inside is 3x² + 1.", "dy/dx = 5(3x² + 1)⁴", "Done!"];
const WRONG = 2;

function Paper({ marked }: { marked: boolean }) {
  return (
    <div className={`sheet h-full ${marked ? "" : "shadow-none"}`}>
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
      <p className={`min-h-18 pt-4 font-sans leading-snug font-bold ${marked ? "pl-[34%] text-pen" : "text-soft"}`}>
        {marked ? "Forgot the derivative of the inside: times 6x" : "Looks done…"}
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
  const [shown, setShown] = useState(38);
  const clipPath = useMotionTemplate`inset(-40px ${useTransform(at, (v) => 100 - v)}% -40px -40px)`;
  const x = useTransform(at, (v) => `${v}%`);

  useEffect(() => {
    if (reduced) return at.set(38);
    intro.current = animate(at, 38, { duration: 1.6, delay: 0.5, ease: [0.5, 0, 0.2, 1] });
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

  function drop() {
    if (pointer.current === null) return;
    const gliding = glide.current?.state === "running";
    setShown(Math.round(keep(pointer.current + (gliding ? 0 : gap.current))));
    // A quick tap lets go before the glide is over, so it keeps going to where the tap was.
    if (!gliding) pointer.current = null;
  }

  return (
    <figure>
      <div
        onPointerDown={grab}
        onPointerMove={(e) => e.buttons > 0 && drag(e)}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="relative cursor-ew-resize touch-pan-y rounded-md select-none has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ink"
      >
        <Paper marked />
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
      <figcaption className="pt-4 text-center font-bold">Drag to uncover the mistake</figcaption>
    </figure>
  );
}
