import type { Mood } from "@/lib/types";

const SKIN = ["#f6cfa8", "#c98a5e", "#8d5a3b", "#eab38a", "#5f3b29"];
const HAIR = ["#2b1d16", "#6b3e1f", "#111122", "#a5572a", "#3b2a52"];
const SHIRT = ["#3b5bdb", "#0b7a75", "#d9480f", "#7048a8", "#c2255c"];

/** The mottled blue backdrop of a school picture day */
function PictureDay({ seed }: { seed: number }) {
  return (
    <>
      <defs>
        <radialGradient id={`pd${seed}`} cx="50%" cy="36%" r="78%">
          <stop offset="0" stopColor="#b3d6ff" />
          <stop offset="0.55" stopColor="#5f93e3" />
          <stop offset="1" stopColor="#2f569c" />
        </radialGradient>
        <filter id={`pm${seed}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed={seed % 97} />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.7 0 0 0 -0.62" />
        </filter>
      </defs>
      <rect width="64" height="64" fill={`url(#pd${seed})`} />
      <rect width="64" height="64" filter={`url(#pm${seed})`} opacity="0.32" />
    </>
  );
}

/** A simple student portrait. The same name always gets the same face. With `photo`, it's a square school photo. */
export function Avatar({ name, mood = "neutral", size = 56, photo = false }: { name: string; mood?: Mood; size?: number; photo?: boolean }) {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const skin = SKIN[hash % 5];
  const hair = HAIR[(hash >>> 3) % 5];
  const style = (hash >>> 6) % 3;
  const mouth = { neutral: "M27 41h10", confused: "M26 42q3-3 6 0t6 0", happy: "M25 39q7 8 14 0" }[mood];
  return (
    <svg viewBox="0 0 64 64" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} aria-hidden className={`shrink-0 ${photo ? "" : "rounded-full"}`}>
      {photo ? <PictureDay seed={hash} /> : <rect width="64" height="64" fill="#fff0a8" />}
      {style === 1 && <path d="M14 30q0-20 18-20t18 20v18H14z" fill={hair} />}
      <path d="M10 66q0-16 22-16t22 16z" fill={SHIRT[(hash >>> 9) % 5]} />
      <rect x="27" y="42" width="10" height="11" rx="5" fill={skin} />
      <ellipse cx="32" cy="32" rx="14" ry="16" fill={skin} />
      {style === 0 && <path d="M17 30q-1-17 15-17t15 17q-4-9-15-9t-15 9z" fill={hair} />}
      {style === 1 && <path d="M17 31q0-17 15-17t15 17q-8-2-11-9-5 8-19 9z" fill={hair} />}
      {style === 2 && (
        <g fill={hair}>
          <circle cx="21" cy="20" r="7" /><circle cx="32" cy="15" r="8" /><circle cx="43" cy="20" r="7" />
        </g>
      )}
      {/* The bigger faces blink now and then, each on its own beat */}
      <g fill="#1c1d3b" className={size >= 44 ? "blink" : undefined} style={size >= 44 ? { "--every": `${5 + (hash % 4)}s`, "--wait": `${(hash % 9) * 0.7}s` } as React.CSSProperties : undefined}><circle cx="26" cy="32" r="1.9" /><circle cx="38" cy="32" r="1.9" /></g>
      {mood === "confused" && <path d="M23 26l6 2M41 25l-6 1" stroke="#1c1d3b" strokeWidth="1.8" strokeLinecap="round" />}
      <path d={mouth} fill="none" stroke="#1c1d3b" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
