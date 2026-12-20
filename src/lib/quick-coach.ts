import type { Coaching, Personality, StudentReply } from "./types";

type Work = { lines: string[]; wrongLine: number | null; correction: string | null; studentName: string; personality: Personality; feedback: string };

const COMMON = new Set("about after again because before being could does doing from have here into just like look more need over should some than that their them then there these they thing think this those what when where which while will with would your".split(" "));
const words = (text: string) => new Set((text.toLowerCase().match(/[\p{L}\p{N}²³⁴^()+/=.]+/gu) ?? []).map((w) => w.replace(/^[().]+|[().]+$/g, "")).filter((w) => (w.length > 3 || /\d/.test(w)) && !COMMON.has(w)));
const shared = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length;
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];

/** Line numbers the teacher mentions, counted from 0. */
function linesNamed(text: string) {
  const named = [...text.matchAll(/\b(?:line|step|part|row|number)s?\s*#?(\d)\b/gi)].map((m) => Number(m[1]) - 1);
  ORDINALS.forEach((word, i) => { if (new RegExp(`\\b${word} (?:line|step|part)\\b`, "i").test(text)) named.push(i); });
  return named;
}

/** True if the teacher sends the student to look again at a line, and it isn't the one with the mistake. Praise for another line is fine. */
export function sendsToWrongLine(text: string, wrongLine: number) {
  const sent = [...text.matchAll(/\b(?:look(?:ing)?(?:\s+(?:again|closely|carefully|back))?\s+(?:at|over)|(?:re-?)?(?:check|read|think about)|revisit|go back to|redo|fix)\s+(?:your\s+|the\s+)?(?:line|step)\s*#?(\d)\b/gi)].map((m) => Number(m[1]) - 1);
  return sent.length > 0 && !sent.includes(wrongLine) && !linesNamed(text).includes(wrongLine);
}

/**
 * A backup for when the AI is busy or out of free requests. It checks the same four goals with simple rules,
 * so a teacher always gets something useful. The page says so when it's used.
 */
export function quickCoach(w: Work): Coaching {
  const { feedback, wrongLine, lines, studentName: name } = w;
  const said = words(feedback.replace(/\b(line|step|part|row|number)s?\s*#?\d/gi, ""));
  const named = linesNamed(feedback);
  const asks = feedback.includes("?");
  // "Not good" isn't praise, and one kind word doesn't make up for a rude one.
  const praise = feedback.replace(/\b(not|isn't|wasn't|aren't|never|no)\s+(\w+\s+)?(nice|good|great|well|close|solid|strong|clear|clearly|careful|right|correct)\b/gi, "");
  const kind = !/\b(stupid|idiots?|idiotic|dumb|lazy|hopeless|pathetic|shut up|morons?|losers?)\b/i.test(feedback) && (/\b(nice|good|great|well|love|like how|strong|solid|close|almost|thank|thanks|right track|awesome|excellent|clear|clearly|careful|proud|happy|keep going|you can|you've got)\b/i.test(praise) || /\b(is|are|looks?|got|that's|you're)\s+(exactly\s+|all\s+)?(right|correct)\b/i.test(praise));
  const quality = {
    asksQuestion: { met: asks, why: asks ? "Your question gives them something to think about." : "Try ending with one short question they can test for themselves." },
    encouraging: { met: kind, why: kind ? "Your message sounds kind." : "Try starting with one thing they did well. It makes the rest easier to hear." },
  };

  if (wrongLine === null) {
    const claims = /\b(wrong|mistakes?|errors?|incorrect|fix|redo)\b/i.test(feedback.replace(/\b(no|any|without|zero|not a)\s+(single\s+)?(mistakes?|errors?)\b/gi, "").replace(/\b(nothing|isn't|not)\s+wrong\b/gi, ""));
    const specific = named.length > 0 || shared(said, words(lines.join(" "))) >= 2;
    return {
      quick: true,
      rubric: {
        withholdsAnswer: { met: !claims, why: claims ? `Next time, trust your check. ${name}'s work holds up.` : "You didn't send them looking for a mistake that isn't there." },
        pointsToStep: { met: specific, why: specific ? "You named something they really did." : "Try naming one line you liked, so they know what to repeat." },
        ...quality,
      },
      tip: "You could ask how they'd explain it to a friend. That shows you how deep the understanding goes.",
    };
  }

  const atLine = words(lines[wrongLine]);
  const points = named.length ? named.includes(wrongLine) : shared(said, atLine) >= Math.min(2, Math.max(1, atLine.size));
  const seen = words(lines.join(" "));
  const answer = [...words(w.correction ?? "")].filter((x) => !seen.has(x));
  const flat = (text: string) => text.toLowerCase().replace(/\s+/g, " ").replace(/[.!]+$/, "").trim();
  const tells = (w.correction && flat(feedback).includes(flat(w.correction))) || answer.length > 0 && answer.filter((x) => said.has(x)).length / answer.length >= 0.7;
  const n = wrongLine + 1;
  return {
    quick: true,
    rubric: {
      withholdsAnswer: { met: !tells, why: tells ? "Try leaving out the corrected step, so they get to find it." : "You left the fix for them to find." },
      pointsToStep: { met: points, why: points ? "They'll know where to look." : `Try naming line ${n}, so they know where to look.` },
      ...quality,
    },
    tip: !points ? `You could say, "Read line ${n} again. How do you know that's true?"`
      : !asks ? `You could ask, "How could you check line ${n}?"`
      : `You could ask them to explain line ${n} out loud. Students often catch it themselves.`,
  };
}

/** What the student says back when the AI can't write it. */
export function quickReply(w: Work, helpful: boolean): StudentReply {
  const { wrongLine, correction, personality } = w;
  if (wrongLine === null) {
    return helpful
      ? { understood: true, text: "Thanks. I wasn't sure if I got it, so that helps." }
      : { understood: false, text: "I went over it again and I still get the same thing. Which part do you think is off?" };
  }
  if (!helpful) return { understood: false, text: personality === "rushed" ? "Ok but where? It all looks fine to me." : "I read it again and I'm still not sure which part you mean. Can you tell me where to look?" };
  const start = { rushed: "Oh wait, yeah.", overconfident: "Huh. Ok, I was sure about that one.", anxious: "Oh, I think I see it now.", careful: "I went back and checked that line.", chatty: "Ohh ok, I see what happened there." }[personality];
  return { understood: true, text: `${start} Line ${wrongLine + 1} should be more like this. ${correction ?? "I'll redo that step."}` };
}
