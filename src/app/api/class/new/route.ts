import { z } from "zod";
import { newClass } from "@/lib/classroom";
import { handle, readBody } from "@/lib/route";

export const maxDuration = 120;

const Body = z.object({ courseId: z.string().max(100), fresh: z.boolean().default(false) });

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const { courseId, fresh } = await readBody(request, Body);
    return { id: await newClass(teacher.id, courseId, fresh) };
  });
