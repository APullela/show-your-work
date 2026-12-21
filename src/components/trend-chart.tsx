"use client";
import { useEffect, useRef, useState } from "react";

type Point = { id: string; label: string; course: string; score: number; count: number };
const H = 240;
const PAD = { top: 24, right: 44, bottom: 32, left: 36 };

export function TrendChart({ points }: { points: Point[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const x = (i: number) => PAD.left + (i / Math.max(points.length - 1, 1)) * (width - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v / 100) * (H - PAD.top - PAD.bottom);
  const last = points.length - 1;
  const shown = active === null ? null : points[active];

  return (
    <div>
      <div
        ref={box}
        className="relative rounded"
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
          <path d={`M${x(0)},${y(0)}${points.map((p, i) => `L${x(i)},${y(p.score)}`).join("")}L${x(last)},${y(0)}Z`} fill="url(#trend-fill)" />
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="#55567a" />}
          <polyline points={points.map((p, i) => `${x(i)},${y(p.score)}`).join(" ")} fill="none" stroke="#3346d3" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => <circle key={p.id} cx={x(i)} cy={y(p.score)} r={i === active ? 6 : 4.5} fill="#3346d3" stroke="#fff" strokeWidth="2" />)}
          <text x={x(last) + 11} y={y(points[last].score) + 5} fontWeight="700" fill="#1c1d3b">{points[last].score}</text>
          <text x={PAD.left} y={H - 8} fill="#55567a">{points[0].label}</text>
          <text x={x(last)} y={H - 8} textAnchor="end" fill="#55567a">{points[last].label}</text>
        </svg>
        {shown && (
          <div className="pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-base text-white" style={{ left: Math.min(Math.max(x(active!), 96), width - 96) }}>
            <b>{shown.score}</b> · {shown.label}<br />{shown.course}
          </div>
        )}
      </div>
    </div>
  );
}
