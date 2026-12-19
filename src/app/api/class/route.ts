import { z } from "zod";
import { submitClass } from "@/lib/classroom";
import { handle, readBody } from "@/lib/route";

const Body = z.object({
  setId: z.string().max(100),
  picked: z.array(z.number().int().min(0)).min(2).max(5),
  misconception: z.string().max(300),
  feedback: z.string().trim().min(5).max(1500),
});

export const POST = (request: Request) => handle(async (teacher) => submitClass(teacher.id, await readBody(request, Body)));
