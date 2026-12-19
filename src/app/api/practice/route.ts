import { z } from "zod";
import { startPractice } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

const Body = z.object({ courseId: z.string().max(100), unitNumber: z.number().int().nullable() });

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const { courseId, unitNumber } = await readBody(request, Body);
    return { id: await startPractice(teacher.id, courseId, unitNumber) };
  });
