"use client";
import { NAME, SITE } from "@/lib/site";
import { useState } from "react";

/** Copies a short result to send to a colleague. It never says which line or what the mistake was. */
export function CopyResult({ name, lineCorrect, misconceptionCorrect, goals }: { name: string; lineCorrect: boolean; misconceptionCorrect: boolean; goals?: number }) {
  const [done, setDone] = useState<"" | "copied" | "failed">("");
  const text = [
    `${NAME}, ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}`,
    `Today's student: ${name}`,
    `${lineCorrect ? "✅" : "🟨"} Found the line`,
    `${misconceptionCorrect ? "✅" : "🟨"} Named the idea`,
    ...(goals === undefined ? [] : [`${"💛".repeat(goals)}${"🤍".repeat(4 - goals)} Feedback`]),
    `${SITE}/today`,
  ].join("\n");
  return (
    <div className="rounded-2xl border-2 border-ink bg-[#ff9fb8] p-4 text-center">
      <p className="font-bold">Everyone gets {name} today. How will your colleagues do?</p>
      <button
        className="btn btn-quiet mt-3"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone("copied");
          } catch {
            setDone("failed");
          }
        }}
      >
        {done === "copied" ? "Copied. Paste it anywhere" : "Copy my result"}
      </button>
      <p role="status" className="sr-only">{done === "copied" ? "Copied" : ""}</p>
      {done === "failed" && <pre className="mt-3 rounded-lg bg-white p-3 text-left font-sans text-base whitespace-pre-wrap">{text}</pre>}
    </div>
  );
}
