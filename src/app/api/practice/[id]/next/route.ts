import { after } from "next/server";
import { nextQuestion, topUpBank } from "@/lib/practice";
import { handle } from "@/lib/route";

export const maxDuration = 120;

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(async (teacher) => {
    const question = await nextQuestion(teacher.id, id);
    if (question) after(() => topUpBank(teacher.id, id).catch((error) => console.error("Top-up failed:", error)));
    return { question };
  });
}
