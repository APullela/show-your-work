/** The recheck gets 1.7 seconds, so a question loads in about 2 even when the AI is slow. */
export const RECHECK_MS = 1700;
export type Verdict = "ok" | "bad" | "unsure" | "no answer";

/**
 * A question is thrown out only if two models both say its key is wrong.
 * "unsure" means one doubted it and there was no second opinion. "no answer" means nobody replied in time.
 */
export async function recheck(looksRight: (opinion: 0 | 1, msLeft: number) => Promise<boolean>, deadline: number): Promise<Verdict> {
  const ask = async (opinion: 0 | 1) => {
    const left = deadline - Date.now();
    if (left < 150) return undefined;
    const late = new Promise<undefined>((done) => setTimeout(done, left));
    return Promise.race([looksRight(opinion, left).catch(() => undefined), late]);
  };
  const first = await ask(0);
  if (first === undefined) return "no answer";
  if (first) return "ok";
  const second = await ask(1);
  return second === undefined ? "unsure" : second ? "ok" : "bad";
}
