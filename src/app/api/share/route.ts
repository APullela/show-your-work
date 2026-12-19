import { z } from "zod";
import { Problem } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";
import { addReport, removeReport, startSharing, stopSharing } from "@/lib/share";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("stop") }),
  z.object({ action: z.literal("add"), code: z.string().min(1).max(40) }),
  z.object({ action: z.literal("remove"), teacherId: z.string().max(100) }),
]);

export const POST = (request: Request) =>
  handle<unknown>(async (teacher) => {
    if (teacher.isGuest) throw new Problem("You need a free account for this.", 403);
    const body = await readBody(request, Body);
    if (body.action === "start") return startSharing(teacher.id);
    if (body.action === "stop") return stopSharing(teacher.id);
    if (body.action === "add") return addReport(teacher.id, body.code);
    return removeReport(teacher.id, body.teacherId);
  });
