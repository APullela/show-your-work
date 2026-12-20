"use client";
import { useEffect } from "react";

/** Opens every student's details before printing, so the PDF has the full report. */
export function PrintButton({ className = "btn btn-quiet" }: { className?: string }) {
  useEffect(() => {
    const open = () => document.querySelectorAll("details").forEach((d) => (d.open = true));
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  return <button className={className} onClick={() => window.print()}>Print or save as PDF</button>;
}
