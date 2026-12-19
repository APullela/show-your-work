import "server-only";
import { z } from "zod";
import { AiUnavailable } from "./ai/client";
import { getTeacher, type Teacher } from "./auth";
import { Problem } from "./practice";

/** Shared wrapper: checks the login and the input, and turns errors into clear messages. */
export async function handle<T>(work: (teacher: Teacher) => Promise<T>) {
  try {
    const teacher = await getTeacher();
    if (!teacher) return Response.json({ error: "Please log in again." }, { status: 401 });
    return Response.json(await work(teacher));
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
