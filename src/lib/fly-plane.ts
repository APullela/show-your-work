const SHAPE = `<svg viewBox="0 0 96 60" width="62" height="39"><path d="M2 26L92 3L38 57L27 39z" fill="#fff" stroke="#1c1d3b" stroke-width="3.5" stroke-linejoin="round"/><path d="M92 3L27 39L24 57L38 45z" fill="#c9cadb" stroke="#1c1d3b" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
const STEPS = 24;

/** Folds a message into a paper plane and flies it to the student. Only for show, so nothing waits for it. */
export function flyPlane(from: Element | null | undefined, to: Element | null | undefined) {
  if (!from || !to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 }, end = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const far = Math.hypot(end.x - start.x, end.y - start.y);
  if (far < 60 || end.y < -80 || end.y > window.innerHeight + 80) return;
  // It swoops up above both ends before it lands.
  const bend = { x: (start.x + end.x) / 2, y: Math.max(20, Math.min(start.y, end.y) - 60 - far * 0.22) };
  const spot = (t: number) => ({ x: (1 - t) ** 2 * start.x + 2 * t * (1 - t) * bend.x + t * t * end.x, y: (1 - t) ** 2 * start.y + 2 * t * (1 - t) * bend.y + t * t * end.y });

  const plane = document.createElement("div");
  plane.className = "plane-mail";
  plane.setAttribute("aria-hidden", "true");
  plane.innerHTML = SHAPE;
  document.body.append(plane);
  const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS, { x, y } = spot(t), next = spot(Math.min(1, t + 0.02)), prev = spot(Math.max(0, t - 0.02));
    const angle = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI;
    const size = t < 0.12 ? 0.3 + t * 7 : t > 0.85 ? 1.14 - (t - 0.85) * 5 : 1.14;
    // Flying left, it's turned over so it isn't upside down.
    const left = end.x < start.x;
    return { transform: `translate(${x - 31}px, ${y - 20}px) rotate(${left ? angle - 180 - 18 : angle + 18}deg) scale(${left ? -size : size}, ${size})`, opacity: t < 0.95 ? 1 : 0 };
  });
  plane.animate(frames, { duration: Math.min(1100, 600 + far * 0.6), easing: "cubic-bezier(0.35, 0, 0.35, 1)" }).finished.finally(() => {
    plane.remove();
    to.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
  }).catch(() => {});
}
