import { respond } from "@/lib/route";
import { deal } from "@/lib/warm-up";

/** A stack of cards. It's the same for everyone, saves nothing and needs no account. */
export async function GET(request: Request) {
  return respond(async () => deal(new URL(request.url).searchParams.get("subject") ?? "all", 40));
}
