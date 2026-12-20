/** A fixed shuffle: the same id always gets the same place, so the daily order looks random but never changes. */
const place = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Everyone gets the same student on the same day (UTC). It goes through them all before any comes back. */
export function studentOfTheDay<T extends { id: string }>(all: T[], now = new Date()): T {
  const order = [...all].sort((a, b) => place(a.id) - place(b.id) || a.id.localeCompare(b.id));
  return order[Math.floor(now.getTime() / 86_400_000) % order.length];
}
