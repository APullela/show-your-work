"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { CATEGORY_COLOR } from "@/lib/looks";
import { becomeGuest } from "@/lib/use-start";
import { Avatar } from "./avatar";
import { useSubjectFilter } from "./subject-filter";

type Card = { id: string; name: string; category: string; total: number; done: number; next: { id: string; prompt: string; names: string[]; best?: number } };

export function ClassCards({ cards, signedIn }: { cards: Card[]; signedIn: boolean }) {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState("");
  // Someone who isn't signed in becomes a guest first, so a class opens right away.
  async function open(e: MouseEvent, id: string) {
    if (signedIn || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (opening) return;
    setOpening(id);
    setError("");
    try {
      await becomeGuest();
      router.push(`/class/${id}`);
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
      setOpening(null);
    }
  }
  const { shown, search, pills, none } = useSubjectFilter(cards);
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pt-12"><h2 className="text-3xl font-bold">Pick a class</h2>{search}</div>
      {pills}
      {error && <p role="alert" className="mt-4 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
      <ul className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ id, name, category, total, done, next }) => (
          <motion.li key={id} layout="position" transition={{ duration: 0.25 }}>
            <Link href={`/class/${next.id}`} prefetch={signedIn ? undefined : false} onClick={(e) => open(e, next.id)} aria-busy={opening === next.id} className="group aria-busy:opacity-60 flex h-full flex-col justify-between gap-5 rounded-2xl border-2 border-ink lift raised p-5" style={{ background: CATEGORY_COLOR[category] }}>
              <span>
                <span className="flex items-start justify-between gap-3 text-base"><span>{name}</span><b className="shrink-0 rounded-full bg-white px-3">{done ? `${done} of ${total} done` : `${total} ${total === 1 ? "class" : "classes"}`}</b></span>
                <b className="block pt-2 text-xl leading-snug">{next.prompt}</b>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className="flex" aria-hidden>{next.names.map((n, i) => <span key={n} className="-ml-2 first:ml-0 rounded-full border-2 border-white transition-[margin,translate] duration-300 ease-(--ease-out) group-hover:ml-0.5 group-hover:first:ml-0 group-hover:-translate-y-1 motion-reduce:transition-none" style={{ transitionDelay: `${i * 30}ms` }}><Avatar name={n} size={36} /></span>)}</span>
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
