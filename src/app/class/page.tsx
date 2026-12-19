import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ModeSwitch } from "@/components/mode-switch";
import { Nav } from "@/components/nav";
import { requireTeacher } from "@/lib/auth";
import { classResults, listClasses } from "@/lib/classroom";
import { CATEGORY_COLOR } from "@/lib/looks";
import { classScoreOf } from "@/lib/score";

export const metadata: Metadata = { title: "Whole class" };

export default async function Classes() {
  const teacher = await requireTeacher();
  const best = new Map<string, number>();
  for (const r of await classResults(teacher.id)) best.set(r.setId, Math.max(best.get(r.setId) ?? 0, classScoreOf(r)));
  return (
    <>
      <Nav teacher={teacher} />
      <main className="dots grow bg-mark">
        <div className="wrap py-10 sm:py-14">
          <ModeSwitch mode="class" />
          <h1 className="text-4xl font-bold sm:text-5xl">Who shares a misunderstanding?</h1>
          <p className="max-w-2xl pt-4 text-lg">Five students answer the same question. Find the ones with the same wrong idea, then help them all at once.</p>
          <ul className="grid gap-4 pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {listClasses().map((c) => (
              <li key={c.id}>
                <Link href={`/class/${c.id}`} className="flex h-full flex-col justify-between gap-5 rounded-2xl border-2 border-ink p-5 transition-shadow hover:shadow-xl" style={{ background: CATEGORY_COLOR[c.course.category] }}>
                  <span>
                    <span className="block text-base">{c.course.name}</span>
                    <b className="block pt-1 text-xl leading-snug">{c.prompt}</b>
                  </span>
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex -space-x-2" aria-hidden>{c.names.map((n) => <span key={n} className="rounded-full border-2 border-white"><Avatar name={n} size={36} /></span>)}</span>
                    {best.has(c.id) && <b className="rounded-full bg-white px-3 py-1 text-base">Best: {best.get(c.id)}</b>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
