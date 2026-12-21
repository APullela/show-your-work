"use client";
import { useEffect, useRef, useState } from "react";

/** How long a page can take before the pencil shows up. Most pages are ready sooner, and then nothing shows. */
const PATIENCE = 160;
/** Give up on a page that never arrives */
const LONGEST = 12000;

/**
 * While the next page loads, a small pencil draws a line across the top of the screen.
 * It starts when a link to another page is clicked, and finishes once the address changes.
 */
export function PagePencil() {
  const [state, setState] = useState<"idle" | "drawing" | "done">("idle");
  const goal = useRef("");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
    const finish = () => {
      clear();
      setState((s) => (s === "drawing" ? "done" : "idle"));
      timers.current.push(window.setTimeout(() => setState("idle"), 450));
      goal.current = "";
    };
    const arrived = () => goal.current && location.pathname + location.search === goal.current;

    const click = (e: MouseEvent) => {
      // Caught on the way down, before the app's own links take over the click
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.origin !== location.origin) return;
      const next = link.pathname + link.search;
      if (next === location.pathname + location.search) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      clear();
      goal.current = next;
      timers.current.push(window.setTimeout(() => { if (!arrived()) setState("drawing"); }, PATIENCE));
      // The address changes once the new page is in place.
      const check = () => {
        if (!goal.current) return;
        if (arrived()) return finish();
        timers.current.push(window.setTimeout(check, 90));
      };
      timers.current.push(window.setTimeout(check, 90));
      timers.current.push(window.setTimeout(finish, LONGEST));
    };
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", finish);
    return () => {
      clear();
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", finish);
    };
  }, []);

  if (state === "idle") return null;
  return (
    <div aria-hidden className={`page-pencil ${state === "done" ? "page-pencil-done" : ""}`}>
      <span className="page-pencil-line" />
      <span className="page-pencil-ride">
        <svg className="page-pencil-tip" viewBox="-2 -2 30 32" width="30" height="32">
          <g transform="rotate(38)" stroke="#1c1d3b" strokeWidth="1.2" strokeLinejoin="round">
            <path d="M0 0L6 -2.8V2.8Z" fill="#f3d3a2" />
            <path d="M0 0L2.3 -1.05V1.05Z" fill="#1c1d3b" />
            <rect x="6" y="-2.8" width="14" height="5.6" fill="#ffd23f" />
            <rect x="20" y="-2.8" width="2.6" height="5.6" fill="#c3c5d8" />
            <rect x="22.6" y="-2.8" width="3.6" height="5.6" rx="1.4" fill="#ff9fb8" />
          </g>
        </svg>
      </span>
    </div>
  );
}
