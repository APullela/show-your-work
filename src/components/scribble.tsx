const LINES = [300, 232, 276, 188];
const GAP = 46;
const SECONDS = 7;
/** Part of each line's time spent writing. The rest moves the pencil to the next line. */
const WRITE = 0.82;

/** Something like handwriting: loops that get a little uneven, with gaps left to the imagination. */
const stroke = (width: number, row: number) =>
  Array.from({ length: Math.round(width / 1.25) + 1 }, (_, i) => {
    const x = i * 1.25;
    return [x + 5.5 * Math.sin(x / 2.6), 25 + row * GAP + (7 + 3.5 * Math.sin(x / 17 + row * 2)) * Math.cos(x / 2.6)] as const;
  });
const length = (points: (readonly [number, number])[]) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
const path = (points: (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

const rows = LINES.map(stroke);
const whole = rows.flat();
const total = length(whole);
const part = 1 / rows.length;
// When the pencil reaches the start and end of each line, in time and in distance.
const stops = rows.flatMap((row, i) => {
  const before = length(whole.slice(0, rows.slice(0, i).flat().length + 1));
  return [[i * part, before / total], [(i + WRITE) * part, (before + length(row)) / total]];
});
const times = [...stops.map(([t]) => t.toFixed(4)), "1"].join(";");
const places = [...stops.map(([, p]) => Math.min(1, p).toFixed(4)), "1"].join(";");

/** Shown while a student's work is on its way: a pencil writing line after line. */
export function Scribble() {
  return (
    <svg viewBox="-4 0 330 196" className="block w-full max-w-md overflow-visible motion-reduce:hidden" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
      {rows.map((row, i) => (
        <g key={i}>
          <path d={`M0 ${40 + i * GAP}H322`} stroke="var(--color-rule)" strokeWidth="1.5" />
          <path d={path(row)} pathLength={1} stroke="var(--color-ink)" strokeWidth="1.8" strokeDasharray="1 1" strokeDashoffset="1">
            <animate attributeName="stroke-dashoffset" dur={`${SECONDS}s`} repeatCount="indefinite" values="1;1;0;0" keyTimes={`0;${i * part};${((i + WRITE) * part).toFixed(4)};1`} />
          </path>
        </g>
      ))}
      <g stroke="var(--color-ink)" strokeWidth="1.6">
        <g transform="rotate(38)">
          <path d="M0 0l-5-12h10z" fill="#f6cfa8" /><path d="M0 0l-1.900-4.500h3.800z" fill="var(--color-ink)" />
          <path d="M-5-12v-34h10v34z" fill="var(--color-desk)" /><path d="M-5-46v-5h10v5z" fill="#dcdde8" /><path d="M-5-51v-4a5 5 0 0 1 10 0v4z" fill="#ff9fb8" />
        </g>
        <animateMotion dur={`${SECONDS}s`} repeatCount="indefinite" calcMode="linear" path={path(whole)} keyTimes={times} keyPoints={places} />
      </g>
    </svg>
  );
}
