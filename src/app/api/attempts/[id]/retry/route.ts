import { z } from "zod";
import { retryFeedback } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

export const maxDuration = 60;

const Body = z.object({ feedback: z.string().trim().min(5).max(1500) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async (teacher) => retryFeedback(teacher.id, id, (await readBody(request, Body)).feedback));
}
