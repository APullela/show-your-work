"use client";
import { useSyncExternalStore } from "react";

const root = () => document.documentElement;
const listen = (changed: () => void) => {
  const watch = new MutationObserver(changed);
  watch.observe(root(), { attributeFilter: ["data-print"] });
  return () => watch.disconnect();
};

/** Switches every student's handwriting to plain print, and back. The browser remembers it (see layout.tsx). */
export function PrintWriting() {
  const on = useSyncExternalStore(listen, () => "print" in root().dataset, () => false);
  const label = on ? "Show handwriting" : "Show easy-to-read print";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        root().toggleAttribute("data-print", !on);
        try { if (on) localStorage.removeItem("print"); else localStorage.setItem("print", "1"); } catch {}
      }}
      className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink text-lg font-bold transition-colors ${on ? "bg-ink text-white" : "bg-white hover:bg-mark"}`}
    >
      Aa
    </button>
  );
}
