import { z } from "zod";
import { createLive } from "@/lib/live";
import { Problem } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

export async function POST(request: Request) {
  return handle(async (teacher) => {
    if (teacher.isGuest) throw new Problem("Create a free account to start a live round.", 403, "account");
    const { courseId } = await readBody(request, z.object({ courseId: z.string().max(80) }));
    return createLive(teacher.id, courseId);
  });
}
