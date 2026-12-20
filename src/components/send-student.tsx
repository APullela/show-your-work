"use client";
import { SITE } from "@/lib/site";
import { useState } from "react";

/** Copies a link to one student, for a colleague to try. The link gives nothing away. */
export function SendStudent({ id, name }: { id: string; name: string }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const path = `/student/${id}`;
  return (
    <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-[#ffd9e2] px-4 py-3">
      <p className="grow basis-52">How would a colleague help {name}? They won&apos;t need an account.</p>
      <button className="link" onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.origin + path);
          setState("copied");
        } catch {
          setState("failed");
        }
      }}>{state === "copied" ? "Link copied" : `Copy a link to ${name}`}</button>
      <p role="status" className="sr-only">{state === "copied" ? "Link copied" : ""}</p>
      {state === "failed" && <p className="basis-full break-all">{SITE}{path}</p>}
    </div>
  );
}
