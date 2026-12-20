"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "@/lib/client";
import { BusyButton } from "./busy-button";

/** Start a round on the big screen, or join one with its code. */
export function LiveStart({ canHost, courses }: { canHost: boolean; courses: { id: string; name: string }[] }) {
  const router = useRouter();
  const [courseId, setCourse] = useState("mix");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="grid items-start gap-7 md:grid-cols-2">
      <section className="pop-card bg-white sm:p-7">
        <h2 className="text-2xl font-bold">Start one</h2>
        <p className="pt-1">Open this on the screen everyone can see. It takes about 10 minutes.</p>
        {canHost ? (
          <form className="space-y-5 pt-5" onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              router.push(`/live/${(await post<{ code: string }>("/api/live", { courseId })).code}`);
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}>
            <label className="block">
              <span className="block pb-1 font-bold">Students from</span>
              <select value={courseId} onChange={(e) => setCourse(e.target.value)} className="field">
                <option value="mix">A mix anyone can answer</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <BusyButton busy={busy} className="w-full">Start a live round</BusyButton>
          </form>
        ) : (
          <>
            <Link href="/login?mode=signup" className="btn mt-5 w-full">Create a free account to start</Link>
            <p className="pt-4">Already have one? <Link href="/login?mode=login" className="link">Log in</Link></p>
          </>
        )}
        {error && <p role="alert" className="pt-4 font-bold text-pen">{error}</p>}
      </section>
      <section className="pop-card bg-mark sm:p-7">
        <h2 className="text-2xl font-bold">Join one</h2>
        <p className="pt-1">No account needed. The code is on the big screen.</p>
        <form className="space-y-5 pt-5" onSubmit={(e) => { e.preventDefault(); router.push(`/live/${code}`); }}>
          <label className="block">
            <span className="block pb-1 font-bold">4-character code</span>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4))} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="field text-center font-mono text-3xl font-bold tracking-[0.35em]" />
          </label>
          <button className="btn btn-quiet w-full" disabled={code.length !== 4}>Join</button>
        </form>
      </section>
    </div>
  );
}
