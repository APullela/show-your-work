"use client";
import Link from "next/link";
import { useStart } from "@/lib/use-start";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";

type Today = { studentName: string; course: string; prompt: string; practiceId?: string; done: boolean };

/** One new student a day, the same for everyone. A quick way in without picking a course. */
export function TodayCard({ today, signedIn = true, here = false }: { today: Today; signedIn?: boolean; /** Already on the page about today's student */ here?: boolean }) {
  const { busy, error, start } = useStart(signedIn);
  const { studentName: name, course, prompt, practiceId, done } = today;
  return (
    <section aria-labelledby="today" className="mb-12 pop-card bg-[#ff9fb8]">
      <div className="flex items-center gap-x-5 gap-y-4 max-sm:flex-wrap">
        <span className="shrink-0 rounded-full border-4 border-white"><Avatar name={name} size={72} mood={done ? "happy" : "neutral"} /></span>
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
