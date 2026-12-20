import { liveState } from "@/lib/live";
import { respond } from "@/lib/route";

/** What the round looks like now. Phones ask for this every couple of seconds. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const player = new URL(request.url).searchParams.get("player")?.slice(0, 40);
  return respond(() => liveState(code, player || undefined));
}
