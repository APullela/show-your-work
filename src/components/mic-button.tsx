"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { canListen, newListener, type Listener } from "@/lib/voice";

const never = () => () => {};

/** Talk instead of typing. The words go into the box, where they can still be changed before sending. */
export function MicButton({ value, onChange, disabled, small = false }: { value: string; onChange: (text: string) => void; disabled?: boolean; small?: boolean }) {
  const available = useSyncExternalStore(never, canListen, () => false);
  const listener = useRef<Listener | null>(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => listener.current?.abort(), []);
  // Sending ends the turn, so it stops listening too.
  useEffect(() => { if (disabled) listener.current?.abort(); }, [disabled]);
  if (!available) return null;

  function start() {
    const mic = newListener()!;
    const before = value.trim();
    window.speechSynthesis?.cancel();
    mic.lang = "en-US";
    mic.continuous = true;
    mic.interimResults = true;
    mic.onresult = (e) => onChange([before, Array.from(e.results, (r) => r[0].transcript.trim()).join(" ")].filter(Boolean).join(" "));
    mic.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setError("Your browser blocked the microphone. Allow it for this site, then try again.");
      else if (e.error !== "aborted") setError(e.error === "no-speech" ? "We didn't hear anything. Try again a bit closer." : "The microphone isn't working right now. You can type instead.");
    };
    mic.onend = () => { setOn(false); listener.current = null; };
    listener.current = mic;
    setError("");
    setOn(true);
    mic.start();
  }

  const label = on ? "Stop listening" : "Say it out loud";
  return (
    <>
      <button type="button" aria-pressed={on} disabled={disabled} onClick={() => (on ? listener.current?.stop() : start())} aria-label={small ? label : undefined} title={small ? label : undefined} className={`btn ${on ? "bg-pen hover:bg-pen!" : "btn-quiet"} ${small ? "size-13 shrink-0 px-0!" : ""}`}>
        <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {on ? [5, 12, 19].map((x, i) => <path key={x} className="sound-bar" style={{ animationDelay: `${i * 0.14}s` }} d={`M${x} 6v12`} />) : <><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>}
        </svg>
        {!small && label}
      </button>
      {error && <p role="alert" className="order-last basis-full rounded-lg bg-penwash px-4 py-3">{error}</p>}
    </>
  );
}
