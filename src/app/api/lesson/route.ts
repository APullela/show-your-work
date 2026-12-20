import { z } from "zod";
import { startLesson } from "@/lib/practice";
import { handle, readBody } from "@/lib/route";

// Writing a student and checking them can take up to a minute, or longer with a second try.
export const maxDuration = 120;

const Body = z.object({ courseId: z.string().max(100), unitNumber: z.number().int(), question: z.string().trim().min(8).max(400) });

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const { courseId, unitNumber, question } = await readBody(request, Body);
    return { id: await startLesson(teacher.id, courseId, unitNumber, question) };
  });
