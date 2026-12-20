import type { Personality } from "./types";

export type LiveStudent = { name: string; personality: Personality; prompt: string; lines: string[]; isCode: boolean; context: string };

/** What the big screen and every phone show. The answer is only in it once the host shows the results. */
export type LiveState = {
  code: string;
  /** -1 while people join, then the number of the student, from 0 */
  step: number;
  total: number;
  shown: boolean;
  done: boolean;
  joined: number;
  /** A face for each phone that joined, newest last */
  faces: string[];
  answered: number;
  student: LiveStudent | null;
  /** This phone's face and answer */
  me: { face: string; answer: { line: number | null; met: boolean[] | null } | null } | null;
  result: null | {
    wrongLine: number | null;
    correction: string | null;
    misconception: string | null;
    explanation: string;
    /** One per line, then "no mistake" as null */
    picks: { line: number | null; count: number }[];
    /** Good feedback from the room, with no names */
    words: string[];
  };
  summary: null | { rows: { name: string; prompt: string; right: number; total: number }[]; wroteFeedback: number; goals: number[]; mine: number };
};
