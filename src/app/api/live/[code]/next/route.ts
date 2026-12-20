import { z } from "zod";
import { nextLive } from "@/lib/live";
import { handle, readBody } from "@/lib/route";

const Next = z.object({ step: z.number().int().min(-1).max(20), shown: z.boolean(), finish: z.boolean().default(false) });

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(async (teacher) => {
    const { finish, ...from } = await readBody(request, Next);
    return nextLive(teacher.id, code, from, finish);
  });
}
