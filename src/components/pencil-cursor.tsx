"use client";
import { useEffect } from "react";

const FRAME_MS = 130;

/** The pencil cursor slowly rolls around its own length. The lead stays on the same spot, so pointing stays exact. */
export function PencilCursor() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;
    let eraser = false;
    const page = document.documentElement;
    const over = (e: PointerEvent) => {
      eraser = Boolean((e.target as Element).closest?.("a, button, summary, label, [role=button], input[type=range]"));
    };
    void import("@/lib/pencil-frames").then(({ PENCIL_FRAMES }) => {
      if (stopped) return;
      const looks = PENCIL_FRAMES.map((frame) => `image-set(url("${frame}") 2x) 3 3, auto`);
      let n = 0;
      timer = setInterval(() => {
        if (eraser || document.hidden) return;
        n = (n + 1) % looks.length;
        page.style.cursor = looks[n];
      }, FRAME_MS);
      document.addEventListener("pointerover", over, { passive: true });
    });
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("pointerover", over);
      page.style.cursor = "";
    };
  }, []);
  return null;
}
