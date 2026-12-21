"use client";
import Link from "next/link";
import { useStart } from "@/lib/use-start";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";

/** Today's date the way an old film camera stamped it on a photo, like 12 21 '26 */
function filmDate() {
  const [month, day, year] = new Date().toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "2-digit", timeZone: "America/New_York" }).split("/");
  return `${month} ${day} '${year}`;
}

type Today = { studentName: string; course: string; prompt: string; practiceId?: string; done: boolean };

/** One new student a day, the same for everyone. A quick way in without picking a course. */
export function TodayCard({ today, signedIn = true, here = false }: { today: Today; signedIn?: boolean; /** Already on the page about today's student */ here?: boolean }) {
  const { busy, error, start } = useStart(signedIn);
  const { studentName: name, course, prompt, practiceId, done } = today;
  return (
    <section aria-labelledby="today" className="mb-12 pop-card bg-[#ff9fb8]">
      <div className="flex items-center gap-x-5 gap-y-4 max-sm:flex-wrap">
        <span className="today-photo shrink-0">
          <Avatar name={name} size={76} mood={done ? "happy" : "neutral"} photo />
          {/* The date a film camera prints in the corner, so the photo was taken today */}
          <span aria-hidden className="film-date" suppressHydrationWarning>{filmDate()}</span>
          <svg viewBox="0 0 24 60" className="today-clip" fill="none" stroke="#8a8fa3" strokeWidth="3.4" strokeLinecap="round" aria-hidden><path d="M8 18V8a4 4 0 0 1 8 0v38a7 7 0 0 1-14 0V14" /></svg>
        </span>
        <div className="min-w-0 grow basis-48">
          <h2 id="today" className="text-2xl font-bold">Today&apos;s student: {name}</h2>
          <p className="pt-1">{done ? "You've met today's student. A new one comes tomorrow." : <>{course}. <b>{prompt}</b></>}</p>
        </div>
        {done ? <Link href={here ? `/report/${practiceId}` : "/today"} className="btn btn-quiet shrink-0 max-sm:w-full">{here ? "See how it went" : "See what everyone picked"}</Link> : (
          <BusyButton busy={busy !== null} className="shrink-0 max-sm:w-full" onClick={() => start({ today: true })}>{practiceId ? `Go back to ${name}` : `Help ${name}`}</BusyButton>
        )}
      </div>
      {error && <p role="alert" className="pt-3 font-bold">{error}</p>}
    </section>
  );
}
