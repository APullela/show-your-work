/** A dial for the average score. The needle swings up from zero when the page opens. */
export function ScoreDial({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, score));
  // From -90deg (0 points) to 90deg (100 points)
  const angle = -90 + (value / 100) * 180;
  const bands = [
    { from: 0, to: 50, color: "#ff8fab" },
    { from: 50, to: 70, color: "#ffab73" },
    { from: 70, to: 85, color: "#ffd23f" },
    { from: 85, to: 100, color: "#7fdfae" },
  ];
  const point = (v: number, r: number) => {
    const a = Math.PI * (1 - v / 100);
    return [110 + r * Math.cos(a), 112 - r * Math.sin(a)];
  };
  const arc = (from: number, to: number, r: number) => {
    const [x1, y1] = point(from, r);
    const [x2, y2] = point(to, r);
    return `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  return (
    <figure className="no-print hidden shrink-0 rounded-3xl border-2 border-ink bg-white px-6 pt-5 pb-4 shadow-[-6px_6px_0_var(--color-ink)] lg:block" aria-label={`Average score ${value} out of 100`}>
      <svg viewBox="0 0 220 130" width="240" height="142" aria-hidden className="overflow-visible">
        {bands.map((b) => <path key={b.from} d={arc(b.from, b.to, 84)} fill="none" stroke={b.color} strokeWidth="26" />)}
        <path d={arc(0, 100, 97)} fill="none" stroke="#1c1d3b" strokeWidth="2.5" />
        <path d={arc(0, 100, 71)} fill="none" stroke="#1c1d3b" strokeWidth="2.5" />
        <path d="M13 112h26M181 112h26" stroke="#1c1d3b" strokeWidth="2.5" strokeLinecap="round" />
        {[0, 25, 50, 75, 100].map((t) => {
          const [x1, y1] = point(t, 71);
          const [x2, y2] = point(t, 62);
          return <path key={t} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#1c1d3b" strokeWidth="2.5" strokeLinecap="round" />;
        })}
        <g className="dial-needle" style={{ "--to": `${angle}deg` } as React.CSSProperties}>
          <path d="M110 112L104 108L110 40L116 108Z" fill="#1c1d3b" stroke="#1c1d3b" strokeWidth="2" strokeLinejoin="round" />
        </g>
        <circle cx="110" cy="112" r="9" fill="#ffd23f" stroke="#1c1d3b" strokeWidth="2.5" />
      </svg>
      <figcaption className="-mt-1 text-center"><b className="font-display text-3xl">{value}</b><span className="text-soft"> / 100 on average</span></figcaption>
    </figure>
  );
}
