"use client";
import { useEffect, useRef } from "react";
import { PIECES, type PieceName } from "./scenery-art";

type Land = { hills: [string, string, string]; pieces: PieceName[] };

// Eleven pieces each, left to right. Every other one is left out on phones.
const LANDS = {
  school: { hills: ["#8ec5ff", "#7fdfae", "#4cc38a"], pieces: ["books", "treeMint", "pencil", "globe", "treeOrange", "school", "treePink", "blockA", "flask", "ruler", "openBook"] },
  math: { hills: ["#c0aaff", "#7fdfae", "#ffd23f"], pieces: ["setSquare", "treeMint", "calculator", "pencil", "blockPi", "protractor", "ruler", "blockX", "laptop", "treePink", "books"] },
  science: { hills: ["#8ec5ff", "#fff0a8", "#c0aaff"], pieces: ["flask", "plant", "tubes", "planet", "treeOrange", "atom", "bulb", "booksShort", "globe", "treePink", "flask"] },
  history: { hills: ["#ff9fb8", "#ffd23f", "#7fdfae"], pieces: ["globe", "columnShort", "books", "column", "treeMint", "temple", "treeOrange", "columnShort", "openBook", "column", "ink"] },
  english: { hills: ["#c0aaff", "#8ec5ff", "#7fdfae"], pieces: ["ink", "treeMint", "openBook", "pencil", "blockA", "school", "treeOrange", "booksShort", "bubbleA", "pencilBlue", "books"] },
  language: { hills: ["#ff9fb8", "#ffd23f", "#7fdfae"], pieces: ["globe", "treeMint", "bubbleA", "temple", "treePink", "bubbleB", "column", "booksShort", "bubbleC", "treeOrange", "openBook"] },
  arts: { hills: ["#ff9fb8", "#c0aaff", "#8ec5ff"], pieces: ["palette", "treeMint", "pencilPink", "note", "treeOrange", "masks", "pencilBlue", "blockA", "palette", "note", "books"] },
  career: { hills: ["#ff9fb8", "#ffd23f", "#7fdfae"], pieces: ["laptop", "treeMint", "calculator", "cap", "treeOrange", "school", "bulb", "gear", "booksShort", "pencil", "globe"] },
  night: { hills: ["#3a3c83", "#2f3169", "#4a47a3"], pieces: ["tubes", "bulb", "atom", "ruler", "pencilPink", "planet", "column", "blockPi", "globe", "note", "books"] },
} satisfies Record<string, Land>;
export type Scene = keyof typeof LANDS;

// Heights are in em from the bottom, so one font size scales the whole landscape.
const RIDGE = [
  (x: number) => 9.6 + 2.2 * Math.sin(x * 0.09 + 1) + 1.1 * Math.sin(x * 0.21),
  (x: number) => 5.9 + 1.9 * Math.sin(x * 0.1 + 3.4),
  (x: number) => 2.7 + 1.4 * Math.sin(x * 0.075 + 5.4),
];
const TOP = 14;
const STEPS = Array.from({ length: 51 }, (_, i) => i * 2);
const ridge = RIDGE.map((y) => STEPS.map((x) => [x, y(x)]));
const clip = ridge.map((r) => `polygon(${r.map(([x, y]) => `${x}% ${(TOP - y).toFixed(2)}em`).join(",")},100% 100%,0 100%)`);
const path = ridge.map((r) => r.map(([x, y], i) => `${i ? "L" : "M"}${x} ${(TOP - y).toFixed(2)}`).join(""));
// What's printed on each hill.
const PRINT = [
  "repeating-linear-gradient(45deg, rgb(28 29 59 / 0.07) 0 2px, transparent 2px 15px)",
  "radial-gradient(rgb(28 29 59 / 0.13) 1.6px, transparent 1.8px) 0 0 / 15px 15px",
  "linear-gradient(rgb(28 29 59 / 0.08) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, rgb(28 29 59 / 0.08) 1px, transparent 1px) 0 0 / 22px 22px",
];
const SPOTS: { x: number; hill: 0 | 1 | 2; size: number }[] = [
  { x: 6, hill: 1, size: 0.95 }, { x: 15, hill: 0, size: 0.72 }, { x: 23, hill: 2, size: 0.8 }, { x: 33, hill: 0, size: 0.72 }, { x: 41, hill: 1, size: 0.75 },
  { x: 52, hill: 0, size: 0.85 }, { x: 62, hill: 1, size: 0.72 }, { x: 70, hill: 2, size: 0.74 }, { x: 78, hill: 0, size: 0.82 }, { x: 87, hill: 1, size: 0.9 }, { x: 95, hill: 2, size: 0.95 },
];
const CLOUDS = [{ x: 12, y: 19, size: 5.5 }, { x: 44, y: 21.5, size: 4 }, { x: 70, y: 20, size: 6 }];

/** A pop-up book landscape along the bottom of a page. Its pieces stand up when it comes into view, and the hills shift a little with the mouse. */
export function Scenery({ scene }: { scene: Scene }) {
  const land: Land = LANDS[scene];
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const watcher = new IntersectionObserver((seen) => {
      const e = seen.at(-1)!;
      if (e.isIntersecting) el.dataset.up = "";
      el.toggleAttribute("data-away", !e.isIntersecting);
    }, { rootMargin: "0px 0px -40px" });
    watcher.observe(el);
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || frame || el.hasAttribute("data-away")) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        el.style.setProperty("--look", String(0.5 - e.clientX / window.innerWidth));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <div ref={box} className="scenery" aria-hidden>
      {scene === "night"
        ? Array.from({ length: 16 }, (_, i) => <i key={i} className="scenery-star" style={{ left: `${(i * 37 + 4) % 100}%`, bottom: `${17 + ((i * 29) % 13)}em`, fontSize: `${0.5 + (i % 3) * 0.2}em` }} />)
        : CLOUDS.map((c) => <Cloud key={c.x} {...c} />)}
      <div className="scenery-plane">
        <svg viewBox="0 0 260 60" width="13em" height="3em">
          <path d="M0 44Q40 60 78 40T160 36" fill="none" stroke={scene === "night" ? "#fff" : "#1c1d3b"} strokeWidth="3" strokeDasharray="3 10" strokeLinecap="round" opacity=".5" />
          <path d="M172 26L258 4L206 56L196 38z" fill="#fff" stroke="#1c1d3b" strokeWidth="3" strokeLinejoin="round" /><path d="M258 4L196 38L192 58L206 44z" fill="#c9cadb" stroke="#1c1d3b" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      </div>
      {land.hills.map((color, hill) => (
        <div key={hill} className="scenery-hill" style={{ "--far": hill } as React.CSSProperties}>
          {SPOTS.map((s, i) => s.hill === hill && <Standing key={i} name={land.pieces[i]} {...s} order={i} />)}
          <svg className="scenery-ridge" viewBox={`0 0 100 ${TOP}`} preserveAspectRatio="none" style={{ height: `${TOP}em` }}>
            <path d={`${path[hill]}V${TOP}H0z`} fill="#1c1d3b" opacity=".16" transform="translate(-0.45 -0.32)" />
            <path d={path[hill]} fill="none" stroke="#fff" strokeOpacity={scene === "night" ? 0.35 : 1} strokeWidth="5" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="scenery-ground" style={{ height: `${TOP}em`, clipPath: clip[hill], background: `${PRINT[hill]}, ${color}` }} />
        </div>
      ))}
    </div>
  );
}

/** Low enough that the hill in front hides the foot of a wide piece, even on a slope. */
function foot(hill: number, x: number, width: number) {
  return Math.min(...[-1, 0, 1].map((side) => RIDGE[hill](x + side * width * 0.8))) - 0.35;
}

function Standing({ name, x, hill, size, order }: { name: PieceName; x: number; hill: number; size: number; order: number }) {
  const { w, h, cut, art } = PIECES[name];
  return (
    <div className={`scenery-spot ${order % 2 ? "max-sm:hidden" : ""}`} style={{ left: `${x}%`, bottom: `${foot(hill, x, (w * size) / 16).toFixed(2)}em` }}>
      <svg
        className="scenery-piece"
        onClick={(e) => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) e.currentTarget.animate([{ transform: "none" }, { transform: "scale(1.12, 0.8)", offset: 0.18 }, { transform: "translateY(-2.6em) scale(0.94, 1.08) rotate(5deg)", offset: 0.48 }, { transform: "scale(1.08, 0.9)", offset: 0.8 }, { transform: "none" }], { duration: 620, easing: "ease-out" }); }}
        viewBox={`-12 -10 ${w + 18} ${h + 10}`} style={{ width: `${((w + 18) * size) / 16}em`, animationDelay: `${0.15 + ((order * 5) % 11) * 0.06}s` }}>
        <path d={cut} fill="#1c1d3b" opacity=".2" transform="translate(-7 5)" />
        <path d={cut} fill="#fff" stroke="#fff" strokeWidth="7" strokeLinejoin="round" />
        {art}
      </svg>
    </div>
  );
}

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  const shape = "M22 60a20 20 0 0 1 2 -40a28 28 0 0 1 52 -6a22 22 0 0 1 34 14a17 17 0 0 1 -2 32z";
  return (
    <svg className="scenery-cloud" viewBox="-6 -4 140 72" style={{ left: `${x}%`, bottom: `${y}em`, width: `${size}em` }}>
      <path d={shape} fill="#1c1d3b" opacity=".13" transform="translate(-4 5)" /><path d={shape} fill="#fff" /><path d="M22 60a20 20 0 0 1 2 -40q-8 24 14 40z" fill="#1c1d3b" opacity=".07" />
    </svg>
  );
}
