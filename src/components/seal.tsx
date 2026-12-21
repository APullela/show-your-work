/** The serrated edge of a foil seal: 44 points, in and out */
const EDGE = Array.from({ length: 44 }, (_, k) => {
  const a = (k * Math.PI) / 22;
  const r = k % 2 ? 44.5 : 47.5;
  return `${(48 + r * Math.cos(a)).toFixed(2)},${(48 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + (k * Math.PI) / 5;
  const r = k % 2 ? 4.6 : 11;
  return `${(48 + r * Math.cos(a)).toFixed(2)},${(48 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** A red foil seal with the app's name around the edge, like the one on a certificate. Only one goes on a page. */
export function Seal({ words = "SHOW YOUR WORK ★ PRACTICE RECORD ★", className = "" }: { words?: string; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={`seal shrink-0 ${className}`} aria-hidden>
      <defs>
        <radialGradient id="seal-foil" cx="70%" cy="25%" r="85%">
          <stop offset="0" stopColor="#ff6b81" />
          <stop offset="0.45" stopColor="#d6283b" />
          <stop offset="1" stopColor="#9e0f2b" />
        </radialGradient>
        <path id="seal-ring" d="M48 48m-33.5 0a33.5 33.5 0 1 1 67 0a33.5 33.5 0 1 1-67 0" />
      </defs>
      <polygon points={EDGE} fill="url(#seal-foil)" stroke="#1c1d3b" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="48" cy="48" r="40.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx="48" cy="48" r="25.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
      <text fill="#fff" fontSize="8.6" fontWeight="800" letterSpacing="0.4" style={{ fontFamily: "var(--font-title)" }}>
        <textPath href="#seal-ring" textLength="207" lengthAdjust="spacing">{words}</textPath>
      </text>
      <polygon points={STAR} fill="#ffd23f" stroke="#1c1d3b" strokeWidth="1.2" strokeLinejoin="round" />
      {/* A glint across the foil */}
      <path d="M22 30c8-12 22-18 36-17" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
