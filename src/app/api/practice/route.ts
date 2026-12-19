import { z } from "zod";
import { startPractice } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

const Body = z.object({ courseId: z.string().max(100), unitNumber: z.number().int().nullable(), mode: z.enum(["fix", "fresh"]).optional() });

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const { courseId, unitNumber, mode } = await readBody(request, Body);
    return { id: await startPractice(teacher.id, courseId, unitNumber, mode) };
  });
