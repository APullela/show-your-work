"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

const SHORT: Record<string, string> = {
  "AP Capstone": "Capstone",
  "AP Career Kickstart": "Career",
  "Grades 3 to 9": "Grades 3-9",
  "History and Social Sciences": "History",
  "Math and Computer Science": "Math and CS",
  "World Languages and Cultures": "Languages",
};

/** The search box and subject pills above a list of courses, and the courses they leave. */
export function useSubjectFilter<T extends { name: string; category: string }>(courses: T[]) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return courses.filter(
      (c) => (category === "All" || c.category === category) && words.every((w) => `${c.name} ${c.category}`.toLowerCase().includes(w)),
    );
  }, [courses, query, category]);
  const controls = (
    <>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search all ${courses.length} courses`} aria-label="Search courses" className="field mt-6 max-w-sm text-lg transition-[max-width] duration-300 ease-out focus:max-w-2xl" />
      <div className="flex flex-wrap gap-2 pt-5" role="group" aria-label="Filter by subject">
        {["All", ...new Set(courses.map((c) => c.category))].map((name) => (
          <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)} className="relative min-h-11 rounded-full border-2 border-ink bg-white px-4 font-bold">
            {category === name && <motion.span layoutId="subject" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className={`relative transition-colors ${category === name ? "text-white" : ""}`}>{SHORT[name] ?? name}</span>
          </button>
        ))}
      </div>
    </>
  );
  const none = shown.length === 0 && <p className="pt-6 text-soft">No course matches “{query}”. Try a subject, like “history”.</p>;
  return { shown, controls, none };
}
