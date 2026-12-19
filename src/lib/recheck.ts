/** The recheck gets 1.7 seconds, so a question loads in about 2 even when the AI is slow. */
export const RECHECK_MS = 1700;
export type Verdict = "ok" | "bad" | "unsure" | "no answer";

/**
 * One model saying the key is right is enough. A question is thrown out only if two models both say it's wrong.
 * If a model is busy, the other one is asked instead.
 * "unsure" means one doubted it and the other couldn't answer. "no answer" means neither replied in time.
 */
export async function recheck(looksRight: (opinion: 0 | 1, msLeft: number) => Promise<boolean>, deadline: number): Promise<Verdict> {
  const ask = async (opinion: 0 | 1) => {
    const left = deadline - Date.now();
    if (left < 150) return undefined;
    const late = new Promise<undefined>((done) => setTimeout(done, left));
    return Promise.race([looksRight(opinion, left).catch(() => undefined), late]);
  };
  let doubts = 0;
  for (const opinion of [0, 1] as const) {
    const right = await ask(opinion);
    if (right) return "ok";
    if (right === false) doubts++;
  }
  return doubts === 2 ? "bad" : doubts === 1 ? "unsure" : "no answer";
}
