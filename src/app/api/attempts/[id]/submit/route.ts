import { z } from "zod";
import { submitAnswer } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

export const maxDuration = 60;

const Body = z.object({
  line: z.number().int().min(0).nullable(),
  misconception: z.string().trim().min(3).max(300).nullable(),
  feedback: z.string().trim().min(5).max(1500),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async (teacher) => submitAnswer(teacher.id, id, await readBody(request, Body)));
}
