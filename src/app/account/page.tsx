import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmLater } from "@/components/confirm-later";
import { DeleteAccount } from "@/components/delete-account";
import { IdBadge } from "@/components/id-badge";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { user } from "@/lib/schema";
import { requireTeacher } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Your account" };

export default async function Account() {
  const teacher = await requireTeacher("/account");
  if (teacher.isGuest) redirect("/login?save=1&next=/account");
  const [row] = await (await getDb()).select({ joined: user.createdAt }).from(user).where(eq(user.id, teacher.id));
  const joined = (row?.joined ?? new Date()).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <>
      <main className="under-nav dots grow bg-mark px-5 py-10 sm:py-14"><Paper scene="school" />
        <div className="mx-auto grid max-w-5xl items-start gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="pop-card bg-white sm:p-9">
          <h1 className="text-4xl font-bold">Your account</h1>
          <dl className="space-y-3 pt-6 text-lg">
            <div><dt className="text-base text-soft">Name</dt><dd className="font-bold">{teacher.name}</dd></div>
            <div><dt className="text-base text-soft">Email</dt><dd className="font-bold wrap-anywhere">{teacher.email}{teacher.confirmed && <span className="ml-2 rounded-full bg-goodwash px-3 py-1 text-base text-good">Confirmed</span>}</dd></div>
          </dl>
          {emailEnabled() && !teacher.confirmed && <ConfirmLater email={teacher.email} />}
          <p className="pt-6">We keep your name, email, answers and scores, and no other teacher can see them unless you share your score report code. The person who runs this site can see your name, email and scores, and the site doesn&apos;t show them what you wrote. Your feedback is sent to an AI service for coaching, without your name or email.</p>
          <DeleteAccount />
        </div>
        <div className="-mt-10 sm:-mt-14"><IdBadge name={teacher.name} id={teacher.id} joined={joined} confirmed={teacher.confirmed} /></div>
        </div>
      </main>
    </>
  );
}
