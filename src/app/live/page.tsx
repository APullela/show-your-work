import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { LiveStart } from "@/components/live-start";
import { LiveSteps } from "@/components/live-steps";
import { ModeSwitch } from "@/components/mode-switch";
import { getTeacher } from "@/lib/auth";
import { courses } from "@/lib/courses";

export const metadata: Metadata = { title: "Live round", description: "Put a student on the big screen. Everyone finds the mistake on their phone." };

export default async function Live() {
  const teacher = await getTeacher();
  return (
    <main className="under-nav dots grow bg-[#7fdfae]"><Paper scene="science" />
      <div className="wrap py-10 sm:py-14">
        {teacher && <ModeSwitch mode="live" />}
        <h1 className="text-4xl font-bold sm:text-5xl">Live round</h1>
        <p className="max-w-2xl pt-4 pb-9 text-lg">For a staff meeting, a training day or a room full of friends. One student goes on the big screen, and everyone finds the mistake on their phone.</p>
        <LiveStart canHost={Boolean(teacher && !teacher.isGuest)} courses={courses.map(({ id, name }) => ({ id, name }))} />
        <LiveSteps />
      </div>
    </main>
  );
}
