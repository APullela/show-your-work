"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { CATEGORY_COLOR } from "@/lib/looks";
import { Avatar } from "./avatar";
import { useSubjectFilter } from "./subject-filter";

type Card = { id: string; name: string; category: string; total: number; done: number; next: { id: string; prompt: string; names: string[]; best?: number } };

export function ClassCards({ cards }: { cards: Card[] }) {
  const { shown, search, pills, none } = useSubjectFilter(cards);
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pt-12"><h2 className="text-3xl font-bold">Pick a class</h2>{search}</div>
      {pills}
      <ul className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ id, name, category, total, done, next }) => (
          <motion.li key={id} layout="position" transition={{ duration: 0.25 }}>
            <Link href={`/class/${next.id}`} className="flex h-full flex-col justify-between gap-5 rounded-2xl border-2 border-ink lift p-5" style={{ background: CATEGORY_COLOR[category] }}>
              <span>
                <span className="flex items-start justify-between gap-3 text-base"><span>{name}</span><b className="shrink-0 rounded-full bg-white px-3">{done ? `${done} of ${total} done` : `${total} ${total === 1 ? "class" : "classes"}`}</b></span>
                <b className="block pt-2 text-xl leading-snug">{next.prompt}</b>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="flex -space-x-2" aria-hidden>{next.names.map((n) => <span key={n} className="rounded-full border-2 border-white"><Avatar name={n} size={36} /></span>)}</span>
                {next.best !== undefined && <b className="text-base">Do it again. Best: {next.best}</b>}
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
      {none}
    </section>
  );
}
