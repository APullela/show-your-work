/** Guests practice with the starter questions. The ones AI writes come with a free account. */
export const mayUse = (q: { source: string }, isGuest: boolean) => !isGuest || q.source === "seed";

/** Sent with an error when a free account is the way forward, so the page can offer one. */
export const NEEDS_ACCOUNT = "account";
