import { z } from "zod";
import { answerLive } from "@/lib/live";
import { readBody, respond } from "@/lib/route";

const Answer = z.object({ player: z.uuid(), step: z.number().int().min(0).max(20), line: z.number().int().min(0).max(20).nullable(), feedback: z.string().trim().max(300) });

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return respond(async () => answerLive(code, await readBody(request, Answer)));
}
