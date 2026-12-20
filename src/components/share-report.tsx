"use client";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "@/lib/client";
import { BusyButton } from "./busy-button";

type Sharing = { code: string | null; usedBy: number };

/** Add someone's scores with their code, or get a code so someone can add yours. */
export function ShareReport({ start }: { start: Sharing }) {
  const router = useRouter();
  const [sharing, setSharing] = useState(start);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"add" | "share" | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<{ at: "add" | "share"; text: string } | null>(null);

  async function run(at: "add" | "share", work: () => Promise<void>) {
    setBusy(at);
    setError(null);
    try { await work(); } catch (e) { setError({ at, text: (e as Error).message }); }
    setBusy(null);
  }
  const problem = (at: "add" | "share") => error?.at === at && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error.text}</p>;

  return (
    <div className="no-print grid gap-5 md:grid-cols-2">
      <form className="pop-card bg-[#8ec5ff]" onSubmit={(e) => { e.preventDefault(); void run("add", async () => { await post("/api/share", { action: "add", code }); setCode(""); router.refresh(); }); }}>
        <h2 className="text-2xl font-bold">Add a score report</h2>
        <label htmlFor="code" className="block pt-2 pb-4">Type the code from the other account.</label>
        <div className="flex gap-2">
          <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={14} autoComplete="off" spellCheck={false} placeholder="BCDFG-23456" className="field min-w-0 font-mono" />
          <BusyButton busy={busy === "add"} disabled={busy !== null || code.trim().length < 10}>Add</BusyButton>
        </div>
        {problem("add")}
      </form>
      <section className="pop-card bg-[#7fdfae]">
        <h2 className="text-2xl font-bold">Share mine</h2>
        {sharing.code ? (
          <>
            <p className="pt-2 pb-4">Type this code into the other account. {sharing.usedBy > 0 && <b>{sharing.usedBy} {sharing.usedBy === 1 ? "account has" : "accounts have"} added it.</b>}</p>
            <div className="flex flex-wrap items-center gap-2">
              <motion.output initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="rounded-xl border-2 border-ink bg-white px-4 py-2.5 font-mono text-xl font-bold">{sharing.code}</motion.output>
              <button className="btn btn-quiet" onClick={() => void navigator.clipboard.writeText(sharing.code!).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); })}>{copied ? "Copied" : "Copy"}</button>
              <button className="link" disabled={busy !== null} onClick={() => run("share", async () => setSharing(await post<Sharing>("/api/share", { action: "stop" })))}>Stop sharing</button>
            </div>
          </>
        ) : (
          <>
            <p className="pt-2 pb-4">Get a code for the other account. It shows your name and scores, never what you wrote.</p>
            <BusyButton busy={busy === "share"} disabled={busy !== null} onClick={() => run("share", async () => setSharing(await post<Sharing>("/api/share", { action: "start" })))}>Get my code</BusyButton>
          </>
        )}
        {problem("share")}
      </section>
    </div>
  );
}

export function RemoveReport({ teacherId, name }: { teacherId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return <button className="link no-print" disabled={busy} aria-label={`Remove ${name}`} onClick={async () => { setBusy(true); await post("/api/share", { action: "remove", teacherId }).catch(() => {}); router.refresh(); setBusy(false); }}>Remove</button>;
}
