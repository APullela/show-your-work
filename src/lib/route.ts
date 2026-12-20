import "server-only";
import { z } from "zod";
import { AiUnavailable } from "./ai/client";
import { getTeacher, type Teacher } from "./auth";
import { Problem } from "./practice";

/** Checks the login, then runs the work like `respond`. */
export const handle = <T>(work: (teacher: Teacher) => Promise<T>) =>
  respond(async () => {
    const teacher = await getTeacher();
    if (!teacher) throw new Problem("Please log in again.", 401);
    return work(teacher);
  });

/** Turns errors into clear messages. On its own, it's for the few things that work without a login. */
export async function respond<T>(work: () => Promise<T>) {
  try {
    return Response.json(await work());
  } catch (error) {
    if (error instanceof Problem) return Response.json({ error: error.message, code: error.code }, { status: error.status });
    if (error instanceof AiUnavailable) return Response.json({ error: error.message }, { status: 503 });
    console.error(error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Problem("Expected JSON.", 415);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) throw new Problem("Please check your answer and try again.");
  return parsed.data;
}
