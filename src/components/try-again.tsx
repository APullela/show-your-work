"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { post } from "@/lib/client";
import { MAX_RETRIES, type Retry } from "@/lib/types";
import { BusyButton } from "./busy-button";
import { MicButton } from "./mic-button";

/** Rewrite the feedback after reading the coaching. Only a better score replaces the old one. */
export function TryAgain({ url, name, what = "feedback", feedback, tries, onDone }: {
  url: string; name: string; what?: "feedback" | "message"; feedback: string; tries: number; onDone: (retry: Retry, feedback: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(feedback);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    setBusy(true);
    setError("");
    try {
      const retry = await post<Retry>(url, { feedback: draft });
      setOpen(false);
      onDone(retry, draft.trim());
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  if (!open) return <button className="btn btn-quiet mt-4 w-full" onClick={() => { setDraft(feedback); setOpen(true); }}>Improve my {what}</button>;
  return (
    <motion.form initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="pt-5" onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <label htmlFor="retry" className="block pb-2 font-bold">Say it again to {name}, your way</label>
      <textarea id="retry" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} disabled={busy} rows={4} maxLength={1500} className="field resize-y text-lg" />
      <div className="flex flex-wrap pt-3"><MicButton value={draft} disabled={busy} onChange={setDraft} /></div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
      <BusyButton busy={busy} disabled={draft.trim().length < 5 || draft.trim() === feedback.trim()} className="mt-3 w-full">Send the new version</BusyButton>
      <p className="pt-2 text-base text-soft">Your score can only go up.{MAX_RETRIES - tries === 1 ? " This is your last try." : ""}</p>
    </motion.form>
  );
}
