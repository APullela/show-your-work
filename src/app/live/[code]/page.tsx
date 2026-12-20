import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { LiveHost } from "@/components/live-host";
import { LivePhone } from "@/components/live-phone";
import { getTeacher } from "@/lib/auth";
import { getRoom, liveState, tidyCode } from "@/lib/live";
import { Problem } from "@/lib/practice";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Live round", robots: { index: false } };

/** The QR code as one SVG path, so it stays sharp on a projector. */
function qrPath(text: string) {
  const { data, size } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let d = "";
  data.forEach((on, i) => { if (on) d += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`; });
  return { d, size };
}

/** The person who started the round sees the big screen. Everyone else sees the phone version. */
export default async function LiveRoom({ params }: { params: Promise<{ code: string }> }) {
  const code = tidyCode((await params).code);
  const [teacher, room] = await Promise.all([getTeacher(), getRoom(code).catch((e) => { if (e instanceof Problem) return null; throw e; })]);
  if (!room) {
    return (
      <main className="under-nav wrap max-w-xl grow py-24 text-center">
        <h1 className="text-4xl font-bold">That code isn&apos;t open</h1>
        <p className="py-5 text-lg">Check the code on the big screen. Rounds close after a day.</p>
        <Link href="/live" className="btn">Try another code</Link>
      </main>
    );
  }
  if (teacher?.id === room.hostId) return <LiveHost first={await liveState(code)} qr={qrPath(`${SITE}/live/${code}`)} address={`${new URL(SITE).host}/live`} />;
  return <LivePhone code={code} />;
}
