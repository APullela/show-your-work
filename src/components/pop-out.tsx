"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";

const LAYERS = [
  { title: "The student's work", text: "Mostly right, with one believable mistake.", color: "#ffffff" },
  { title: "The line you pick", text: "Where does the thinking go wrong?", color: "#ffd23f" },
  { title: "The answer key", text: "Saved ahead of time, so scoring is fair.", color: "#ff9fb8" },
  { title: "The student's reply", text: "Good feedback gets them unstuck.", color: "#7fdfae" },
];

const WORK = ["The outside is something to the 5th.", "The inside is 3x² + 1.", "dy/dx = 5(3x² + 1)⁴", "Done!"];

function Layer({ index, open, picked, children }: { index: number; open: MotionValue<number>; picked: number | null; children: React.ReactNode }) {
  const lift = useSpring(0, { stiffness: 260, damping: 22 });
  useEffect(() => lift.set(picked === index ? 34 : 0), [lift, picked, index]);
  const z = useTransform(() => open.get() * index * 92 + lift.get());
  return (
    <motion.div className="absolute inset-0 transition-opacity duration-300" style={{ z, opacity: picked === null || picked === index ? 1 : 0.22 }}>
      {index > 0 && <span className="absolute inset-0 rounded-lg border-2 border-ink/50 bg-white/20" />}
      {children}
    </motion.div>
  );
}

/** Exploded view: one paper lifts apart into its layers as it scrolls into view. */
export function PopOut({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [picked, setPicked] = useState<number | null>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.95", "center 0.55"] });
  const open = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });
  const still = useTransform(() => 1);
  const tiltX = useSpring(50, { stiffness: 120, damping: 18 });
  const tiltZ = useSpring(-32, { stiffness: 120, damping: 18 });
  const spread = reduced ? still : open;

  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[1fr_auto_auto_1fr]">
      <div className="lg:row-start-2">{children}</div>
      <ol className="space-y-3 max-lg:order-2 lg:row-start-3" onPointerLeave={() => setPicked(null)}>
        {LAYERS.map((l, i) => (
          <li key={l.title}>
            <button
              type="button"
              aria-pressed={picked === i}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(i)}
              onFocus={() => setPicked(i)}
              onBlur={() => setPicked(null)}
              onClick={() => setPicked(i)}
              className="flex w-full items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4 text-left transition-transform duration-200 hover:translate-x-2 aria-pressed:translate-x-2"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink font-display text-lg font-bold" style={{ background: l.color }} aria-hidden>{i + 1}</span>
              <span><b>{l.title}</b><span className="block text-base text-soft">{l.text}</span></span>
            </button>
          </li>
        ))}
      </ol>

      <div
        ref={box}
        aria-hidden
        className="pop-stage lg:col-start-2 lg:row-span-4 lg:row-start-1"
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          tiltZ.set(-32 + ((e.clientX - r.left) / r.width - 0.5) * 26);
          tiltX.set(50 - ((e.clientY - r.top) / r.height - 0.5) * 18);
        }}
        onPointerLeave={() => { tiltX.set(50); tiltZ.set(-32); }}
      >
        <motion.div className="pop-paper" style={{ rotateX: tiltX, rotateZ: tiltZ }}>
          <Layer index={0} open={spread} picked={picked}>
            <div className="h-full rounded-lg border-2 border-ink bg-white pt-5 pr-4 pl-12 shadow-2xl">
              <span className="absolute inset-y-0 left-9 w-0.5 bg-[#f2a3b3]" />
              {WORK.map((w, i) => <p key={w} className="hand-quick relative flex h-14 items-center border-b-2 border-rule text-xl whitespace-nowrap"><span className="absolute -left-9 font-sans text-base text-soft">{i + 1}</span>{w}</p>)}
            </div>
          </Layer>
          <Layer index={1} open={spread} picked={picked}>
            <div className="absolute top-34 right-3 left-11 h-12 rounded-md border-2 border-ink bg-desk/80" />
          </Layer>
          <Layer index={2} open={spread} picked={picked}>
            <p className="hand-quick absolute top-12 left-8 rounded-md border-2 border-ink bg-[#ff9fb8] px-4 py-2 text-xl font-bold">Forgot to multiply by 6x</p>
          </Layer>
          <Layer index={3} open={spread} picked={picked}>
            <div className="absolute -right-2 bottom-4 flex items-center gap-3 rounded-2xl border-2 border-ink bg-[#7fdfae] px-4 py-3">
              <Avatar name="Jordan" mood="happy" size={44} /><b className="whitespace-nowrap">Oh wait. I forgot the 6x.</b>
            </div>
          </Layer>
        </motion.div>
      </div>
    </div>
  );
}
