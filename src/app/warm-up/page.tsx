import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { ModeSwitch } from "@/components/mode-switch";
import { WarmUp } from "@/components/warm-up";
import { getTeacher } from "@/lib/auth";
import { SUBJECTS } from "@/lib/warm-up";

export const metadata: Metadata = { title: "Warm-up", description: "Read a student's wrong line and name the idea behind it. How many can you get in 60 seconds?" };

export default async function WarmUpPage() {
  return (
    <main className="under-nav dots grow bg-[#ffab73]"><Paper scene="history" />
      <div className="wrap py-10 sm:py-14">
        <WarmUp subjects={SUBJECTS} tabs={(await getTeacher()) && <ModeSwitch mode="warm" />} />
      </div>
    </main>
  );
}
