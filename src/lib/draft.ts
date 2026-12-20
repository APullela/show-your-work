/** Keeps the answer being typed, in this tab only, so a page refresh doesn't lose it. There's one at a time. */
const KEY = "draft";

export function saveDraft(id: string, draft: object) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ id, draft })); } catch {}
}

export function readDraft<T>(id: string): T | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return saved?.id === id ? saved.draft : null;
  } catch {
    return null;
  }
}

export function clearDraft() {
  try { sessionStorage.removeItem(KEY); } catch {}
}
