import { crowdFor } from "@/lib/practice";
import { handle } from "@/lib/route";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle((teacher) => crowdFor(teacher.id, id));
}
