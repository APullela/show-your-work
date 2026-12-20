"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ENOUGH, type Crowd } from "@/lib/today";

export function CrowdChart({ crowd: { total, picks } }: { crowd: Crowd }) {
  const still = useReducedMotion();
  const share = (n: number) => Math.round((n / total) * 100);
  const found = picks.find((p) => p.right);
  return (
    <section>
      <h2 className="text-xl font-bold">What everyone picked today</h2>
      {!found ? (
        <p className="pt-2">{total <= 1 ? "You're the first teacher today." : `You're one of the first ${total} teachers today.`} Once {ENOUGH} have answered, you&apos;ll see here what everyone picked.</p>
      ) : (
        <>
          <p className="pt-1"><b>{share(found.count)}%</b> of {total} teachers got it right.</p>
          <ul className="space-y-2 pt-4">
            {picks.map(({ line, count, right, yours }) => (
              <li key={String(line)} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-base">
                <span className={right ? "font-bold" : ""}>{line === null ? "No mistake" : `Line ${line + 1}`}</span>
                <span className="relative flex h-8 items-center rounded-md bg-wash">
                  <motion.span className={`absolute inset-y-0 left-0 rounded-md forced-colors:border-2 ${right ? "bg-[#7fdfae]" : "bg-[#c9cadb]"}`} initial={still ? false : { width: 0 }} animate={{ width: `${share(count)}%` }} transition={{ type: "spring", stiffness: 120, damping: 22, delay: 0.15 }} />
                  {(yours || right) && <b className="relative pl-2.5 whitespace-nowrap">{[yours && "You", right && "Right"].filter(Boolean).join(" · ")}</b>}
                </span>
                <span className="text-right font-bold tabular-nums">{share(count)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Looked up once the answer is in, so it can't give anything away. If it doesn't load, the rest of the result still works. */
export function CrowdFor({ attemptId }: { attemptId: string }) {
  const [crowd, setCrowd] = useState<Crowd | null>(null);
  useEffect(() => {
    let here = true;
    fetch(`/api/attempts/${attemptId}/crowd`).then((r) => (r.ok ? r.json() : null)).then((c) => { if (here) setCrowd(c); }).catch(() => {});
    return () => { here = false; };
  }, [attemptId]);
  return crowd && <CrowdChart crowd={crowd} />;
}
