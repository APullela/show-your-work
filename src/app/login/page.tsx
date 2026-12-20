import { Paper } from "@/components/paper";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getTeacher } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";
import { safeNext } from "@/lib/next-page";

export const metadata: Metadata = { title: "Log in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ save?: string; report?: string; mode?: string; next?: string }> }) {
  const { save, report, mode, next: asked } = await searchParams;
  const teacher = await getTeacher();
  if (teacher && !teacher.isGuest) redirect(safeNext(asked) ?? "/setup");
  const saving = Boolean(teacher?.isGuest && save);
  // New visitors are asked to create an account. Anyone who has signed in here before gets the login form.
  const known = (await cookies()).has("has_account");
  const start = !saving && (mode === "login" || (known && mode !== "signup")) ? "login" : "signup";
  const next = report && saving && /^[0-9a-f-]{36}$/.test(report) ? `/report/${report}` : (safeNext(asked) ?? (saving ? "/dashboard" : "/setup"));
  return (
    <div className="under-nav flex grow flex-col dots bg-desk"><Paper scene="school" />
      <main className="grid grow place-items-center px-5 pt-10 pb-16 short:pt-4"><AuthForm saving={saving} next={next} start={start} emailOn={emailEnabled()} /></main>
    </div>
  );
}
