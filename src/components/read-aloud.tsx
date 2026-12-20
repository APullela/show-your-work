"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { speak } from "@/lib/voice";

const never = () => () => {};

/** Reads a student's words in the browser's own voice, and says which line it's on. */
export function useReadAloud(name: string, lines: string[]) {
  const available = useSyncExternalStore(never, () => "speechSynthesis" in window, () => false);
  const [reading, setReading] = useState<number | null>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function toggle() {
    if (reading !== null) {
      speechSynthesis.cancel();
      return setReading(null);
    }
    setReading(0);
    speak(name, lines, { line: setReading, end: () => setReading(null) });
  }

  const label = reading === null ? `Hear ${name}` : "Stop reading";
  const button = available && (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="ml-auto grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-white transition-colors hover:bg-mark">
      <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {reading === null ? <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></> : <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />}
      </svg>
    </button>
  );
  return { reading, button };
}
