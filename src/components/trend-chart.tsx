"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type Point = { id: string; label: string; course: string; score: number; count: number };
const H = 240;
const PAD = { top: 24, right: 44, bottom: 32, left: 36 };
/** Seconds the pencil takes to plot the whole line. */
const DUR = 1.6;
// The pencil eases in and out (the CSS uses cubic-bezier(0.45, 0.05, 0.55, 0.95)), so this works out
// when it reaches a given fraction of the line, and each dot can land right as the pencil gets there.
const bezier = (a: number, b: number) => (s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
const easeTime = bezier(0.45, 0.55);
const easeDone = bezier(0.05, 0.95);
function arrival(fraction: number) {
  let lo = 0, hi = 1;
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (easeDone(mid) < fraction) lo = mid; else hi = mid; }
  return easeTime((lo + hi) / 2) * DUR;
}

export function TrendChart({ points }: { points: Point[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const [go, setGo] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    // The line is plotted once, the first time most of the chart is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setGo(true); seen.disconnect(); }
    }, { threshold: 0.6 });
    seen.observe(el);
    return () => { observer.disconnect(); seen.disconnect(); };
  }, []);

  const x = (i: number) => PAD.left + (i / Math.max(points.length - 1, 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / 100) * (H - PAD.top - PAD.bottom);
  const last = points.length - 1;
  const shown = active === null ? null : points[active];
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.score)}`).join("");
  // How far along the line each point sits, so its dot appears just as the pencil gets there.
  const steps = points.slice(1).map((p, i) => Math.hypot(x(i + 1) - x(i), y(p.score) - y(points[i].score)));
  const total = steps.reduce((a, b) => a + b, 0) || 1;
  const reach = steps.reduce((acc, s) => [...acc, acc[acc.length - 1] + s / total], [0]);

  return (
    <div>
      <div
        ref={box}
        className="plot relative rounded"
        data-go={go ? "" : undefined}
        style={{ "--dur": `${DUR}s` } as CSSProperties}
        tabIndex={0}
        role="img"
        aria-label={`Session scores over time, from ${points[0].score} to ${points[last].score}. Use the arrow keys to read each session.`}
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
          setActive(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));
        }}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive(Math.min((active ?? -1) + 1, last));
          if (e.key === "ArrowLeft") setActive(Math.max((active ?? last + 1) - 1, 0));
        }}
      >
        <svg viewBox={`0 0 ${width} ${H}`} preserveAspectRatio="xMinYMid" width="100%" height={H} aria-hidden className="block" fontSize="14">
          {[0, 50, 100].map((v) => (
            <g key={v}><line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="#dcdde8" /><text x={PAD.left - 8} y={y(v) + 5} textAnchor="end" fill="#55567a">{v}</text></g>
          ))}
          <defs><linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8ec5ff" stopOpacity="0.55" /><stop offset="1" stopColor="#8ec5ff" stopOpacity="0" /></linearGradient></defs>
          <path className="plot-fill" d={`M${x(0)},${y(0)}${points.map((p, i) => `L${x(i)},${y(p.score)}`).join("")}L${x(last)},${y(0)}Z`} fill="url(#trend-fill)" />
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="#55567a" />}
          <path className="plot-line" d={line} pathLength={1} fill="none" stroke="#3346d3" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => <circle key={p.id} className="plot-dot" style={{ "--d": `${arrival(reach[i]).toFixed(3)}s` } as CSSProperties} cx={x(i)} cy={y(p.score)} r={i === active ? 6 : 4.5} fill="#3346d3" stroke="#fff" strokeWidth="2" />)}
          <text className="plot-end" x={x(last) + 11} y={y(points[last].score) + 5} fontWeight="700" fill="#1c1d3b">{points[last].score}</text>
          <text x={PAD.left} y={H - 8} fill="#55567a">{points[0].label}</text>
          <text x={x(last)} y={H - 8} textAnchor="end" fill="#55567a">{points[last].label}</text>
        </svg>
        {/* A blue colored pencil that rides the tip of the line while it is plotted, then lifts off. */}
        <span className="plot-pencil" style={{ offsetPath: `path("${line}")` }} aria-hidden>
          <svg width="40" height="40" viewBox="0 0 40 40">
            <g transform="translate(4 36) rotate(-45)" stroke="#1c1d3b" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M0 0 10-4.5 10 4.5Z" fill="#f4d9a8" />
              <path d="M0 0 4.4-2 4.4 2Z" fill="#3346d3" />
              <path d="M10-4.5h24a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H10Z" fill="#3346d3" />
              <path d="M11 0h24" stroke="#8ec5ff" strokeWidth="1.5" />
            </g>
          </svg>
        </span>
        {shown && (
          <div className="pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-base text-white" style={{ left: Math.min(Math.max(x(active!), 96), width - 96) }}>
            <b>{shown.score}</b> · {shown.label}<br />{shown.course}
          </div>
        )}
      </div>
    </div>
  );
}
