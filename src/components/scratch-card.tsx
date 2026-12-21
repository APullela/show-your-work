"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** How much has to come off before the rest of the foil falls away by itself */
const ENOUGH = 0.42;

/**
 * A scratch-off ticket. Rub the silver foil with the mouse or a finger to see what's under it.
 * With a keyboard it's a button: Enter shows it. It calls onReveal a moment after the foil is gone.
 */
export function ScratchCard({ children, label, hint, onReveal }: { children: ReactNode; label: string; hint: string; onReveal: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dust = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const box = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(box.width * dpr);
    c.height = Math.round(box.height * dpr);
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    const { width: w, height: h } = box;
    const foil = g.createLinearGradient(0, 0, w, h);
    foil.addColorStop(0, "#b9bdcc");
    foil.addColorStop(0.42, "#eceef5");
    foil.addColorStop(0.5, "#d6d9e4");
    foil.addColorStop(0.58, "#f3f4f9");
    foil.addColorStop(1, "#a9aec2");
    g.fillStyle = foil;
    g.fillRect(0, 0, w, h);
    // The foil's grain: tiny light and dark flecks
    for (let i = 0; i < (w * h) / 45; i++) {
      g.fillStyle = i % 2 ? "rgb(255 255 255 / 0.6)" : "rgb(28 29 59 / 0.09)";
      g.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3);
    }
    const family = getComputedStyle(document.body).getPropertyValue("--font-title").trim() || "system-ui";
    g.fillStyle = "#4a4c6e";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 ${Math.min(26, w / 12)}px ${family}, system-ui, sans-serif`;
    g.fillText(label, w / 2, h / 2 - 9);
    g.font = `600 ${Math.min(15, w / 22)}px ${family}, system-ui, sans-serif`;
    g.fillStyle = "#6b6d8c";
    g.fillText(hint, w / 2, h / 2 + 15);
  }, [label, hint]);

  function reveal() {
    if (gone) return;
    setGone(true);
    window.setTimeout(onReveal, 1100);
  }

  function scratch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (gone || (e.pointerType === "mouse" && !e.buttons)) return;
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const r = c.getBoundingClientRect();
    const at = { x: e.clientX - r.left, y: e.clientY - r.top };
    const from = last.current ?? at;
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = 38;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.lineTo(at.x + 0.1, at.y);
    g.stroke();
    // Flakes of foil drop off where it's rubbed
    if (Math.hypot(at.x - from.x, at.y - from.y) > 5 && dust.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const flake = document.createElement("i");
      flake.className = "foil-flake";
      flake.style.left = `${at.x}px`;
      flake.style.top = `${at.y}px`;
      flake.style.setProperty("--dx", `${Math.round(Math.random() * 36 - 18)}px`);
      flake.addEventListener("animationend", () => flake.remove());
      dust.current.append(flake);
    }
    last.current = at;
    if (++moves.current % 8 === 0) check();
  }

  function check() {
    const c = canvas.current!;
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0, all = 0;
    for (let i = 3; i < data.length; i += 4 * 23) {
      all++;
      if (data[i] < 100) clear++;
    }
    if (clear / all > ENOUGH) reveal();
  }

  return (
    <div
      role="button"
      tabIndex={gone ? -1 : 0}
      aria-label={`${label}. ${hint}. Or press Enter to show it.`}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); } }}
      className="relative mt-4 rounded-2xl bg-white p-2.5 shadow-[-4px_6px_0_rgb(28_29_59/0.22)]"
    >
      <div className="relative min-h-24 overflow-hidden rounded-xl border-2 border-dashed border-ink/35">
        <div aria-hidden={!gone} className="grid min-h-24 place-items-center px-4 py-3 text-center">{children}</div>
        <canvas
          ref={canvas}
          aria-hidden
          onPointerDown={(e) => { last.current = null; scratch(e); }}
          onPointerMove={scratch}
          onPointerUp={() => { last.current = null; check(); }}
          onPointerLeave={() => { last.current = null; }}
          className={`absolute inset-0 size-full touch-none transition-opacity duration-500 ${gone ? "pointer-events-none opacity-0" : ""}`}
        />
      </div>
      <div ref={dust} aria-hidden className="pointer-events-none absolute inset-2.5" />
    </div>
  );
}
