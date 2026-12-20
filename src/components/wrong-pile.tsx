"use client";
import type { Body, Engine } from "matter-js";
import { useEffect, useRef, useState } from "react";
import type { Wrong } from "@/lib/pile";
import { useStill } from "@/lib/use-still";

const COLORS = ["#fff0a8", "#8ec5ff", "#7fdfae", "#ffab73", "#c0aaff", "#fff"];
const BALL = 34;

/**
 * Wrong ideas on scraps of paper that fall into a pile. Throw them around, or tap one to crumple it and read what's right.
 * The physics only loads and runs while the pile is on screen. With less motion on, it's a plain grid that works the same way.
 */
export function WrongPile({ items }: { items: Wrong[] }) {
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<{ crumple: (i: number) => void; again: () => void } | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [shown, setShown] = useState<Wrong | null>(null);
  const [falling, setFalling] = useState(false);

  useEffect(() => {
    if (still) return;
    const area = box.current!;
    const notes = [...area.querySelectorAll<HTMLElement>("[data-note]")];
    let gone = false, frame = 0, calm = 0, visible = false, loading = false, last = 0;
    let engine: Engine | null = null, bodies: (Body | null)[] = [];
    let M: typeof import("matter-js");
    let walls: Body[] = [];
    let held: { body: Body; id: number; x: number; y: number; px: number; py: number } | null = null;
    let moved = 0;

    const hidden = (i: number) => notes[i].offsetParent === null;
    const fence = () => {
      if (walls.length) M.Composite.remove(engine!.world, walls);
      const w = area.clientWidth, h = area.clientHeight, solid = { isStatic: true, friction: 0.8 };
      walls = [M.Bodies.rectangle(w / 2, h + 50, w + 400, 100, solid), M.Bodies.rectangle(-50, h / 2 - 1000, 100, h + 2400, solid), M.Bodies.rectangle(w + 50, h / 2 - 1000, 100, h + 2400, solid)];
      M.Composite.add(engine!.world, walls);
    };
    const drop = () => {
      for (const b of bodies) if (b) M.Composite.remove(engine!.world, b);
      const w = area.clientWidth;
      bodies = notes.map((n, i) => {
        if (hidden(i)) return null;
        const bw = n.offsetWidth, bh = n.offsetHeight, x = Math.max(bw / 2, Math.min(w - bw / 2, w * (0.16 + 0.68 * ((i * 0.618) % 1))));
        return M.Bodies.rectangle(x, -80 - i * 95, bw, bh, { angle: ((i % 5) - 2) * 0.16, restitution: 0.18, friction: 0.55, frictionAir: 0.018, density: 0.001, chamfer: { radius: 8 } });
      });
      M.Composite.add(engine!.world, bodies.filter((b) => b !== null));
    };
    const step = (now: number) => {
      frame = 0;
      if (gone || !visible || !engine) return;
      const ms = Math.max(8, Math.min(32, now - last));
      last = now;
      if (held) {
        // Pull the note toward the pencil, and let it keep that speed when it's let go.
        const b = held.body;
        const cap = (v: number) => Math.max(-38, Math.min(38, v));
        M.Body.setVelocity(b, { x: cap((held.x - b.position.x) * 0.28), y: cap((held.y - b.position.y) * 0.28) });
        M.Body.setAngularVelocity(b, b.angularVelocity * 0.9);
      }
      M.Engine.update(engine, ms / 2);
      M.Engine.update(engine, ms / 2);
      bodies.forEach((b, i) => {
        if (b) notes[i].style.transform = `translate(${b.position.x.toFixed(1)}px, ${b.position.y.toFixed(1)}px) translate(-50%, -50%) rotate(${b.angle.toFixed(3)}rad)`;
      });
      // Once everything has settled there's nothing to draw.
      calm = held || bodies.some((b) => b && (b.speed > 0.12 || b.angularSpeed > 0.003)) ? 0 : calm + 1;
      if (calm < 45) frame = requestAnimationFrame(step);
    };
    const wake = () => { calm = 0; if (!frame && visible && engine) { last = performance.now(); frame = requestAnimationFrame(step); } };

    const begin = async () => {
      if (loading) return wake();
      loading = true;
      const loaded = await import("matter-js");
      if (gone) return;
      M = (loaded as unknown as { default?: typeof loaded }).default ?? loaded;
      engine = M.Engine.create({ gravity: { x: 0, y: 1.1, scale: 0.001 } });
      fence();
      drop();
      setFalling(true);
      world.current = {
        crumple(i) {
          const b = bodies[i];
          if (!b) return;
          const ball = M.Bodies.circle(b.position.x, b.position.y, BALL, { restitution: 0.45, friction: 0.5, frictionAir: 0.008, density: 0.0012 });
          M.Composite.remove(engine!.world, b);
          M.Composite.add(engine!.world, ball);
          M.Body.setVelocity(ball, { x: ((i % 3) - 1) * 4, y: -13 });
          M.Body.setAngularVelocity(ball, 0.22);
          bodies[i] = ball;
          wake();
        },
        again() { drop(); wake(); },
      };
      wake();
    };
    const watcher = new IntersectionObserver((seen) => { visible = seen.at(-1)!.isIntersecting; if (visible) void begin(); }, { threshold: 0.25 });
    watcher.observe(area);
    let width = area.clientWidth;
    const sizer = new ResizeObserver(() => {
      if (!engine || area.clientWidth === width) return;
      width = area.clientWidth;
      fence();
      for (const b of bodies) if (b) { M.Body.setPosition(b, { x: Math.min(b.position.x, width - 40), y: Math.min(b.position.y, area.clientHeight - 40) }); }
      wake();
    });
    sizer.observe(area);

    const place = (e: PointerEvent) => { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => {
      moved = 0;
      // On a phone a swipe scrolls the page, so only a mouse or pen can throw.
      if (e.pointerType === "touch" || e.button !== 0 || !engine) return;
      const i = notes.indexOf((e.target as Element).closest<HTMLElement>("[data-note]")!);
      const body = i < 0 ? null : bodies[i];
      if (!body) return;
      held = { body, id: e.pointerId, ...place(e), px: e.clientX, py: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      moved += Math.hypot(e.clientX - held.px, e.clientY - held.py);
      Object.assign(held, place(e), { px: e.clientX, py: e.clientY });
      wake();
    };
    const up = () => { held = null; };
    // A throw isn't a tap.
    const click = (e: MouseEvent) => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } moved = 0; };
    area.addEventListener("pointerdown", down);
    area.addEventListener("click", click, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizer.disconnect();
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("click", click, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (engine) { M.Composite.clear(engine.world, false); M.Engine.clear(engine); }
      world.current = null;
      setFalling(false);
      for (const n of notes) n.style.transform = "";
    };
  }, [still]);

  const pick = (item: Wrong, i: number) => {
    setShown(item);
    if (done.includes(item.id)) return;
    setDone([...done, item.id]);
    world.current?.crumple(i);
  };

  return (
    <div className="pt-8">
      <div className="grid min-h-36 items-center rounded-3xl border-2 border-ink bg-white px-6 py-4 sm:min-h-28" aria-live="polite">
        {shown
          ? <div key={shown.id} className="rise-soft"><p className="text-soft line-through decoration-pen decoration-2">{shown.wrong}</p><p className="pt-1 text-lg leading-snug font-bold">{shown.right}</p></div>
          : <p className="text-lg"><b>Tap a note</b> to crumple it and see what&apos;s right.</p>}
      </div>
      <div ref={box} className={`relative mt-5 ${still ? "flex flex-wrap gap-3 pb-6" : "h-[30rem] sm:h-[26rem] touch-pan-y select-none"}`}>
        {items.map((item, i) => {
          const out = done.includes(item.id);
          return (
            <button
              key={item.id}
              data-note
              onClick={() => pick(item, i)}
              aria-label={out ? `Crumpled: ${item.wrong}` : undefined}
              className={`${i > 7 ? "max-sm:hidden" : ""} ${still ? "" : `absolute top-0 left-0 ${falling ? "" : "invisible"}`} ${out ? "scrap-ball" : "scrap"}`}
              style={{ "--paper": COLORS[i % COLORS.length] } as React.CSSProperties}
            >
              {out ? <Ball /> : item.wrong}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-13 flex-wrap items-center gap-4 border-t-4 border-ink pt-5">
        <p className="text-lg font-bold">{done.length ? `${done.length} crumpled` : "Nothing crumpled yet"}</p>
        {done.length > 0 && <button className="btn btn-quiet" onClick={() => { setDone([]); setShown(null); requestAnimationFrame(() => requestAnimationFrame(() => world.current?.again())); }}>Drop them again</button>}
      </div>
    </div>
  );
}

function Ball() {
  return (
    <svg className="crumple" viewBox="0 0 72 72" width={BALL * 2} height={BALL * 2} aria-hidden strokeLinejoin="round">
      <path d="M17 9Q22 3 29 6Q36 0 43 5Q52 3 55 11Q64 13 63 22Q71 28 67 37Q72 46 64 52Q63 62 53 62Q47 71 38 66Q29 72 23 65Q13 66 12 56Q3 52 6 43Q0 35 6 28Q4 17 13 16z" fill="var(--paper)" stroke="#1c1d3b" strokeWidth="2.5" />
      <path d="M6 28Q4 17 13 16L17 9Q22 3 29 6L21 19L24 33L11 40zM12 56Q3 52 6 43L22 47L34 41L31 55L38 66Q29 72 23 65Q13 66 12 56zM43 24L55 11L53 28L67 37L50 40z" fill="#1c1d3b" opacity=".15" />
      <path d="M43 5L34 16L43 24L50 40L64 52L48 51L53 62L40 58z" fill="#fff" opacity=".4" />
      <path d="M29 6L21 19L34 16L43 5M21 19L24 33L43 24L34 16M24 33L11 40M24 33L34 41L50 40L43 24L53 28M34 41L22 47L6 43M34 41L31 55L48 51L50 40L67 37M31 55L23 65M48 51L64 52" fill="none" stroke="#1c1d3b" strokeWidth="1.3" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}
