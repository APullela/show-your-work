"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { ConfirmEmail } from "./code-forms";

/** On the account page, for teachers who skipped the code when they signed up. */
export function ConfirmLater({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!open) return <button className="btn btn-quiet mt-5" onClick={() => { setOpen(true); void authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" }); }}>Confirm my email</button>;
  return <ConfirmEmail email={email} onDone={() => router.refresh()} />;
}
