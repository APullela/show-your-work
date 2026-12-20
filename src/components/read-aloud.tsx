"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

const never = () => () => {};

/** Reads a student's work in the browser's own voice, and says which line it's on. Nothing is sent anywhere. */
export function useReadAloud(name: string, lines: string[]) {
  const available = useSyncExternalStore(never, () => "speechSynthesis" in window, () => false);
  const [reading, setReading] = useState<number | null>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function toggle() {
    speechSynthesis.cancel();
    if (reading !== null) return setReading(null);
    setReading(0);
    // Each student gets a slightly different pitch, always the same one.
    const pitch = 0.9 + ([...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6) / 10;
    lines.forEach((line, i) => {
      const speech = new SpeechSynthesisUtterance(line);
      speech.lang = "en-US";
      speech.pitch = pitch;
      speech.onstart = () => setReading(i);
      speech.onerror = () => setReading(null);
      if (i === lines.length - 1) speech.onend = () => setReading(null);
      speechSynthesis.speak(speech);
    });
  }

  const button = available && (
    <button type="button" onClick={toggle} aria-label={reading === null ? `Hear ${name} read this` : "Stop reading"} title={reading === null ? `Hear ${name} read this` : "Stop reading"} className="ml-auto grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-white transition-colors hover:bg-mark">
      <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {reading === null ? <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></> : <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />}
      </svg>
    </button>
  );
  return { reading, button };
}
