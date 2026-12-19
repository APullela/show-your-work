import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/nav";
import { getTeacher } from "@/lib/auth";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Log in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ save?: string; report?: string; mode?: string }> }) {
  const teacher = await getTeacher();
  if (teacher && !teacher.isGuest) redirect("/setup");
  const { save, report, mode } = await searchParams;
  const saving = Boolean(teacher?.isGuest && save);
  // New visitors are asked to create an account. Anyone who has signed in here before gets the login form.
  const known = (await cookies()).has("has_account");
  const start = !saving && (mode === "login" || (known && mode !== "signup")) ? "login" : "signup";
  const next = !saving ? "/setup" : report && /^[0-9a-f-]{36}$/.test(report) ? `/report/${report}` : "/dashboard";
  return (
    <div className="flex grow flex-col dots bg-desk">
      <header className="wrap flex h-18 items-center"><Logo /></header>
      <main className="grid grow place-items-center px-5 pt-4 pb-16"><AuthForm saving={saving} next={next} start={start} emailOn={emailEnabled()} /></main>
    </div>
  );
}
