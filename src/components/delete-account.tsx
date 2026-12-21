"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { HoldButton } from "./effects";

/** Needs the password and a long press, because it can't be undone. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function remove() {
    setError("");
    if (!password) return setError("Type your password first.");
    const { error: problem } = await authClient.deleteUser({ password });
    if (problem) return setError(problem.status === 429 ? "Too many tries. Wait a minute and try again." : problem.code === "INVALID_PASSWORD" ? "That password isn't right." : "We couldn't delete your account. Please try again.");
    document.cookie = "has_account=; path=/; max-age=0";
    // A full reload, so nothing from the deleted account stays in memory
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return (
    <section className="mt-8 border-t-2 border-line pt-6">
      <h2 className="text-2xl font-bold">Delete my account</h2>
      <p className="pt-2">This removes your account, answers and score reports for good.</p>
      {!open ? <button className="btn btn-quiet mt-4" onClick={() => setOpen(true)}>Delete my account</button> : (
        <form className="pt-4" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="password" className="block pb-2 font-bold">Your password</label>
          <input id="password" type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
          {error && <p role="alert" className="mt-3 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-4">
            <HoldButton onConfirm={remove} className="rounded-xl border-2 border-pen px-5 py-3 font-bold text-pen">Hold to delete everything</HoldButton>
            <button type="button" className="btn btn-quiet" onClick={() => { setOpen(false); setPassword(""); setError(""); }}>Keep my account</button>
          </div>
        </form>
      )}
    </section>
  );
}
