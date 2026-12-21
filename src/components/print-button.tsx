"use client";
import { useEffect } from "react";

/** Opens every student's details before printing, so the PDF has the full report. `copier` makes it the green Start button on a school copier. */
export function PrintButton({ className = "btn btn-quiet", copier = false }: { className?: string; copier?: boolean }) {
  useEffect(() => {
    const open = () => document.querySelectorAll("details").forEach((d) => (d.open = true));
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  return (
    <button className={`${className} ${copier ? "copier" : ""}`} onClick={() => window.print()}>
      {copier && <svg viewBox="0 0 24 24" width="24" height="24" className="shrink-0" aria-hidden><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 6.8 17.2 12 12 17.2 6.8 12Z" fill="currentColor" /></svg>}
      Print or save as PDF
    </button>
  );
}
