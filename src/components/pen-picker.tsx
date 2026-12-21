"use client";
import { useSyncExternalStore } from "react";

const PENS = [
  { id: "red", label: "Red", color: "#c8193c" },
  { id: "purple", label: "Purple", color: "#7a35c9" },
  { id: "green", label: "Green", color: "#137a45" },
];

const CHANGED = "pen-change";
const listen = (then: () => void) => {
  window.addEventListener(CHANGED, then);
  return () => window.removeEventListener(CHANGED, then);
};
const current = () => document.documentElement.dataset.pen ?? "red";

function choose(id: string) {
  if (id === "red") delete document.documentElement.dataset.pen;
  else document.documentElement.dataset.pen = id;
  try {
    if (id === "red") localStorage.removeItem("pen");
    else localStorage.pen = id;
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

/** The color you mark papers in. Some teachers skip red pen because it can feel harsh to students. */
export function PenPicker() {
  const pen = useSyncExternalStore(listen, current, () => "red");
  return (
    <fieldset className="flex items-center justify-between gap-2 px-3 pb-1">
      <legend className="sr-only">Your pen color</legend>
      <span aria-hidden className="text-soft">Your pen</span>
      <span className="flex gap-2">
        {PENS.map((p) => (
          <label key={p.id} className="pen-swatch" style={{ "--pen": p.color } as React.CSSProperties} title={`${p.label} pen`}>
            <input type="radio" name="pen" value={p.id} checked={pen === p.id} onChange={() => choose(p.id)} className="sr-only" />
            <span className="sr-only">{p.label}</span>
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 3.5l7.5 7.5-8.5 7-8.5 2.5 2.5-8.5z" />
              <path d="M3.5 20.5l6-6" />
              <circle cx="11" cy="13" r="1.6" />
            </svg>
          </label>
        ))}
      </span>
    </fieldset>
  );
}
