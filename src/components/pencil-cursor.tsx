"use client";
import { useEffect } from "react";

const FRAME_MS = 40;

/** The pencil cursor rolls around its own length. The lead stays on the same spot, so pointing stays exact. */
export function PencilCursor() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;
    // Only what's right under the pencil gets the new picture. Changing it on the whole page made everything restyle.
    let under: HTMLElement | SVGElement | null = null;
    const over = (e: PointerEvent) => {
      const next = e.target as HTMLElement | SVGElement;
      if (next === under) return;
      if (under) under.style.cursor = "";
      under = next.style && !next.closest("a, button, summary, label, [role=button], input[type=range], .ring-stage, .logo-3d, .cursor-ew-resize") ? next : null;
    };
    void import("@/lib/pencil-frames").then(({ PENCIL_FRAMES }) => {
      if (stopped) return;
      const looks = PENCIL_FRAMES.map((frame) => `image-set(url("${frame}") 2x) 3 3, auto`);
      let n = 0;
      timer = setInterval(() => {
        if (!under || document.hidden) return;
        n = (n + 1) % looks.length;
        under.style.cursor = looks[n];
      }, FRAME_MS);
      document.addEventListener("pointerover", over, { passive: true });
    });
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("pointerover", over);
      if (under) under.style.cursor = "";
    };
  }, []);
  return null;
}
