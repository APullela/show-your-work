import { replyToAttempt } from "@/lib/practice";
import { handle } from "@/lib/route";

export const maxDuration = 60;

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle((teacher) => replyToAttempt(teacher.id, id));
}
