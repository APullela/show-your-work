/** Where the plane flies: up from the button, once around a loop, then off to the top right */
const FLIGHT = "M10 170C60 150 112 118 150 80C176 54 170 24 144 27C117 30 112 62 133 79C170 108 260 40 420 -70";
/** Thrown, slow through the loop, then speeding away */
const PACE = { dur: "1.8s", fill: "freeze", calcMode: "spline", keyTimes: "0;0.3;0.62;1", keySplines: "0.25 0.6 0.5 1;0.5 0 0.5 1;0.5 0 1 1" } as const;

/** A folded paper plane that carries a sent email away, leaving a dotted pencil trail */
export function PaperPlane() {
  return (
    <svg viewBox="0 0 300 180" className="paper-plane" aria-hidden>
      <mask id="plane-trail" maskUnits="userSpaceOnUse" x="-40" y="-120" width="520" height="340">
        <path d={FLIGHT} pathLength={1} fill="none" stroke="#fff" strokeWidth="10" strokeDasharray="1 2" strokeDashoffset="1">
          <animate attributeName="stroke-dashoffset" values="1;0.74;0.51;0" {...PACE} />
        </path>
      </mask>
      <path className="paper-plane-trail" d={FLIGHT} mask="url(#plane-trail)" />
      <g className="paper-plane-body">
        <path d="M16 0L-12-10L-5 0Z" fill="#fff" />
        <path d="M16 0L-5 0L-10 7Z" fill="#cfe0f7" />
        <path d="M16 0L-12-10L-5 0L-10 7Z" fill="none" stroke="#1c1d3b" strokeWidth="1.6" strokeLinejoin="round" />
        <animateMotion path={FLIGHT} rotate="auto" keyPoints="0;0.26;0.49;1" {...PACE} />
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.84;1" dur="1.8s" fill="freeze" />
      </g>
    </svg>
  );
}
