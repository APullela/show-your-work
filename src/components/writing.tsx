/** Loops of joined-up handwriting, with one tall letter in the middle */
const LOOPS = "M2 16C4 10 8 9 9 14S12 19 14 14S17 9 19 13S22 18 24 15C26 12 27 4 29 5S30 15 29 18S33 14 36 12S40 17 42 15S45 9 48 11S50 18 53 16S57 11 60 12";

/** A small pencil writing a line of loops, for while a student writes back. */
export function Writing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 -9 66 30" width="66" height="30" className={`shrink-0 overflow-visible text-soft ${className}`} aria-hidden>
      <path className="writing-line" pathLength={1} d={LOOPS} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g className="writing-pencil" style={{ offsetPath: `path("${LOOPS}")` }}>
        <g transform="rotate(-50)" stroke="#1c1d3b" strokeWidth="0.9" strokeLinejoin="round">
          <path d="M0 0L5 -2.3V2.3Z" fill="#f3d3a2" />
          <path d="M0 0L1.9 -0.85V0.85Z" fill="#1c1d3b" />
          <rect x="5" y="-2.3" width="11" height="4.6" fill="#ffd23f" />
          <rect x="16" y="-2.3" width="2.2" height="4.6" fill="#c3c5d8" />
          <rect x="18.2" y="-2.3" width="3" height="4.6" rx="1.2" fill="#ff9fb8" />
        </g>
      </g>
    </svg>
  );
}
