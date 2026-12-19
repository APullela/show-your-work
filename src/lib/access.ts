/** Guests practice with the starter questions. The ones AI writes come with a free account. */
export const mayUse = (q: { source: string }, isGuest: boolean) => !isGuest || q.source === "seed";

/** Sent with an error when a free account is the way forward, so the page can offer one. */
export const NEEDS_ACCOUNT = "account";

/**
 * The admin sees every account's progress, so this is strict: the email must be on the list AND confirmed with a code.
 * Otherwise anyone could sign up with the admin's address and get in. `list` is separated by commas.
 */
export function isAdmin(who: { email: string; isGuest: boolean; confirmed: boolean }, list: string | undefined) {
  const admins = (list ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  return !who.isGuest && who.confirmed && admins.includes(who.email.trim().toLowerCase());
}
