import type { Scene } from "@/components/scenery";

/** A color per subject area and a small "sign" per course, used on the course cards. */
export const CATEGORY_COLOR: Record<string, string> = {
  "AP Capstone": "#74ddd9",
  "AP Career Kickstart": "#b7c4ff",
  Arts: "#ffd23f",
  English: "#ff9fb8",
  "Grades 3 to 9": "#cdea78",
  "History and Social Sciences": "#ffab73",
  "Math and Computer Science": "#8ec5ff",
  Sciences: "#7fdfae",
  "World Languages and Cultures": "#c0aaff",
};

/** The paper a student hands in: graph paper for math and physics, green engineering paper for the other sciences, and lined notebook paper (undefined) for the rest. */
export type PaperKind = "graph" | "lab";
export function paperFor(courseId: string): PaperKind | undefined {
  if (courseId.includes("computer-science")) return undefined;
  if (/math|algebra|calculus|statistics|physics/.test(courseId)) return "graph";
  if (/science|biology|chemistry/.test(courseId)) return "lab";
  return undefined;
}

/** The landscape that goes behind each kind of course. */
export const sceneFor = (category: string): Scene => ({
  "AP Capstone": "career", "AP Career Kickstart": "career", Arts: "arts", English: "english", "History and Social Sciences": "history",
  "Math and Computer Science": "math", Sciences: "science", "World Languages and Cultures": "language",
} as Record<string, Scene>)[category] ?? "school";

export const COURSE_SIGN: Record<string, string> = {
  "grades-3-5-math": "1/2", "grades-6-8-math": "%", "algebra-1": "x =", "grades-3-5-science": "☀", "grades-6-8-science": "↻", "grades-6-8-reading-writing": "abc",
  "ap-research": "?", "ap-seminar": "“ ”", "ap-business-personal-finance": "$", "ap-cybersecurity": "***",
  "ap-2-d-art-and-design": "2-D", "ap-3-d-art-and-design": "3-D", "ap-art-history": "Art", "ap-drawing": "2B", "ap-music-theory": "♪",
  "ap-english-language-and-composition": "¶", "ap-english-literature-and-composition": "Ch. 1",
  "ap-african-american-studies": "1865", "ap-comparative-government-and-politics": "Gov", "ap-european-history": "1789",
  "ap-human-geography": "45°N", "ap-macroeconomics": "GDP", "ap-microeconomics": "S, D", "ap-psychology": "Ψ",
  "ap-united-states-government-and-politics": "We", "ap-united-states-history": "1776", "ap-world-history-modern": "1200",
  "ap-calculus-ab": "∫", "ap-calculus-bc": "Σ", "ap-computer-science-a": "{ }", "ap-computer-science-principles": "01",
  "ap-precalculus": "θ", "ap-statistics": "σ", "ap-biology": "DNA", "ap-chemistry": "H₂O", "ap-environmental-science": "CO₂",
  "ap-physics-1-algebra-based": "F=ma", "ap-physics-2-algebra-based": "λ", "ap-physics-c-electricity-and-magnetism": "+ −",
  "ap-physics-c-mechanics": "½mv²", "ap-chinese-language-and-culture": "中", "ap-french-language-and-culture": "ça",
  "ap-german-language-and-culture": "ß", "ap-italian-language-and-culture": "ciao", "ap-japanese-language-and-culture": "あ",
  "ap-latin": "SPQR", "ap-spanish-language-and-culture": "ñ", "ap-spanish-literature-and-culture": "¿?",
};
