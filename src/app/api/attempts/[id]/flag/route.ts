import { flagQuestion } from "@/lib/practice";
import { handle } from "@/lib/route";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle((teacher) => flagQuestion(teacher.id, id));
}
