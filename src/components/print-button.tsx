"use client";
import { useEffect } from "react";

/** Opens every student's details before printing, so the PDF has the full report. */
export function PrintButton() {
  useEffect(() => {
    const open = () => document.querySelectorAll("details").forEach((d) => (d.open = true));
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  return <button className="link py-3" onClick={() => window.print()}>Print or save as PDF</button>;
}
