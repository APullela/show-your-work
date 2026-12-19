"use client";
import { useState } from "react";
import { post } from "@/lib/client";

export function FlagButton({ attemptId }: { attemptId: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (state === "done") return <p role="status" className="text-center text-base text-soft">Thanks. You won&apos;t see this question again.</p>;
  return (
    <p className="text-center text-base text-soft">
      {state === "error" ? "That didn't go through." : "Does this question look wrong?"}{" "}
      <button
        type="button"
        className="link ml-1"
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          try {
            await post(`/api/attempts/${attemptId}/flag`);
            setState("done");
          } catch {
            setState("error");
          }
        }}
      >
        {state === "error" ? "Try again" : "Report it"}
      </button>
    </p>
  );
}
