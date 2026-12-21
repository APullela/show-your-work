"use client";
import Link from "next/link";
import { useState } from "react";
import { post } from "@/lib/client";
import { BusyButton } from "./busy-button";
import { PaperPlane } from "./paper-plane";

/** Sends this report to the teacher's own email. Without `practiceId` it's the whole score report. */
export function EmailReport({ practiceId, confirmed }: { practiceId?: string; confirmed: boolean }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  if (!confirmed) return <Link href="/account" className="btn btn-quiet no-print">Confirm my email to get reports</Link>;
  return (
    <div className="no-print">
      <span className="relative inline-block">
      <BusyButton quiet busy={busy} disabled={Boolean(sent)} onClick={async () => {
        setBusy(true);
        setError("");
        try {
          setSent((await post<{ to: string }>("/api/report/email", { practiceId })).to);
        } catch (e) {
          setError((e as Error).message);
        }
        setBusy(false);
      }}>{sent ? "Sent" : "Email me this report"}</BusyButton>
      {sent && <PaperPlane />}
      </span>
      <p role="status" className={sent ? "max-w-xs pt-2 text-base wrap-anywhere" : "sr-only"}>{sent && `It's on its way to ${sent}. Check spam if you don't see it.`}</p>
      {error && <p role="alert" className="max-w-xs pt-2 text-base font-bold text-pen">{error}</p>}
    </div>
  );
}
