import { z } from "zod";
import { continueChat } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

export const maxDuration = 60;

const Body = z.object({ message: z.string().trim().min(2).max(600) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async (teacher) => continueChat(teacher.id, id, (await readBody(request, Body)).message));
}
