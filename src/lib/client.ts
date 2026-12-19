/** An error from the server. `code` says what would fix it. */
export class PostError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

export async function post<T>(url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error("We couldn't connect. Check your internet and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new PostError(data?.error ?? "Something went wrong. Please try again.", data?.code);
  return data as T;
}
