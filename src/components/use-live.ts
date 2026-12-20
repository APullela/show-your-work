"use client";
import { useEffect, useState } from "react";
import type { LiveState } from "@/lib/live-types";

/** Keeps a live round up to date. It asks again every couple of seconds, and rests while the page is hidden. */
export function useLive(code: string, first: LiveState | null, player?: string) {
  const [state, setState] = useState(first);
  const on = Boolean(state) && !state?.done;
  useEffect(() => {
    if (!on) return;
    let here = true;
    const look = async () => {
      if (document.hidden) return;
      const next = await fetch(`/api/live/${code}${player ? `?player=${player}` : ""}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as LiveState | null;
      // An old reply must not move the round backwards.
      if (here && next) setState((s) => (s && !next.done && (next.step < s.step || (next.step === s.step && ((s.shown && !next.shown) || (s.me?.answer && !next.me?.answer)))) ? s : next));
    };
    const timer = setInterval(look, 2000);
    document.addEventListener("visibilitychange", look);
    return () => { here = false; clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [code, player, on]);
  return [state, setState] as const;
}
