import { z } from "zod";
import { startPractice, startToday } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

const Body = z.union([z.object({ today: z.literal(true) }), z.object({ courseId: z.string().max(100), unitNumber: z.number().int().nullable(), mode: z.enum(["fix", "fresh"]).optional() })]);

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const body = await readBody(request, Body);
    if ("today" in body) return { id: await startToday(teacher.id) };
    const { courseId, unitNumber, mode } = body;
    return { id: await startPractice(teacher.id, courseId, unitNumber, mode) };
  });
