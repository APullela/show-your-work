"use client";
import { useState } from "react";
import type { AccountRow } from "@/lib/admin";
import { Bars } from "./report-bits";

// Fixed time zone, so the server and the browser write the same date.
const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

/** Read only. Each account opens to show its progress. */
export function AdminAccounts({ accounts }: { accounts: AccountRow[] }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = accounts.filter((a) => words.every((w) => `${a.name} ${a.email}`.toLowerCase().includes(w)));
  return (
    <>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" aria-label="Search accounts" className="field max-w-md text-lg" />
      <p className="py-4 text-soft" role="status">{shown.length} {shown.length === 1 ? "account" : "accounts"}, most recently active first</p>
      <ul className="space-y-3">
        {shown.map((a) => (
          <li key={a.id}>
            <details className="group rounded-xl border-2 border-ink bg-white">
              <summary className="flex min-h-16 list-none flex-wrap items-center gap-x-4 gap-y-1 rounded-xl px-4 py-3 hover:bg-mark [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 grow basis-52">
                  <b className="wrap-anywhere">{a.name}</b>
                  <span className="block text-base text-soft wrap-anywhere">{a.email}</span>
                </span>
                <span className="text-base sm:w-44">{a.lastActive ? `Active ${day(a.lastActive)}` : "Hasn't practiced yet"}</span>
                <span className="text-base sm:w-28">{a.students} {a.students === 1 ? "student" : "students"}</span>
                <b className="ml-auto w-20 text-right">{a.total ? `${a.total.score} / 100` : "No score"}</b>
                <svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 transition-transform group-open:rotate-180" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <div className="grid gap-8 border-t-2 border-line px-4 py-6 md:grid-cols-2">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 self-start">
                  <Fact label="Joined" value={day(a.joined)} />
                  <Fact label="Email confirmed" value={a.confirmed ? "Yes" : "Not yet"} />
                  <Fact label="Practice sessions" value={a.sessions} />
                  <Fact label="Whole classes" value={a.classes ? `${a.classes}, average ${a.classScore}` : 0} />
                  {a.total && (
                    <>
                      <Fact label="Found the line" value={`${a.total.line}%`} />
                      <Fact label="Named the misconception" value={`${a.total.misconception}%`} />
                      <Fact label="Feedback quality" value={a.total.feedback === null ? "Not scored yet" : `${a.total.feedback}%`} />
                      <Fact label="Mistakes fixed" value={`${a.fixed} of ${a.fixed + a.toFix}`} />
                    </>
                  )}
                </dl>
                <div>
                  <h2 className="pb-4 text-xl font-bold">Lowest units</h2>
                  {a.weakest.length ? <Bars rows={a.weakest} showCourse /> : <p className="text-soft">Nothing to show until they help a student.</p>}
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="text-lg">{query ? "No account matches that search." : "Nobody has signed up yet."}</p>}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return <div><dt className="text-base text-soft">{label}</dt><dd className="font-bold">{value}</dd></div>;
}
