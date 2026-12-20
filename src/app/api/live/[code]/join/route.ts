import { z } from "zod";
import { joinLive } from "@/lib/live";
import { readBody, respond } from "@/lib/route";

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return respond(async () => joinLive(code, (await readBody(request, z.object({ player: z.uuid() }))).player));
}
