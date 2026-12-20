import { after } from "next/server";
import { z } from "zod";
import { prepareClass, submitClass } from "@/lib/classroom";
import { handle, readBody } from "@/lib/route";

export const maxDuration = 120;

const Body = z.object({
  setId: z.string().max(100),
  picked: z.array(z.number().int().min(0)).min(2).max(5),
  misconception: z.string().max(300),
  feedback: z.string().trim().min(5).max(1500),
});

export const POST = (request: Request) =>
  handle(async (teacher) => {
    const answer = await readBody(request, Body);
    const result = await submitClass(teacher.id, answer);
    after(() => prepareClass(teacher.id, answer.setId).catch((error) => console.error("Writing the next class failed:", error)));
    return result;
  });
