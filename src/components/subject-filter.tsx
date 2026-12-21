"use client";
import { useMemo, useState } from "react";
import { CATEGORY_COLOR } from "@/lib/looks";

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
  const search = (
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search all ${courses.length} courses`} aria-label="Search courses" className="field max-w-sm text-lg" />
  );
  const pills = (
      // The subjects are crayons in the same colors as their courses. The one you pick is pulled up out of the box.
      <div className="flex flex-wrap gap-x-2 gap-y-3 pt-6" role="group" aria-label="Filter by subject">
        {["All", ...new Set(courses.map((c) => c.category))].map((name) => (
          <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)} className="crayon" style={{ "--c": CATEGORY_COLOR[name] ?? "#fff" } as React.CSSProperties}>
            {SHORT[name] ?? name}
            <svg className="crayon-tip" viewBox="0 0 17 40" preserveAspectRatio="none" aria-hidden><path d="M0 1C2.4 1 3.8 2.6 4.8 4.5L13.4 13.6C16.6 16.4 16.6 23.6 13.4 26.4L4.8 35.5C3.8 37.4 2.4 39 0 39" /><path d="M5.6 8.4 11.2 14.2" /></svg>
          </button>
        ))}
      </div>
  );
  const none = shown.length === 0 && <p className="pt-6 text-soft">No course matches “{query}”. Try a subject, like “history”.</p>;
  return { shown, search, pills, none };
}
