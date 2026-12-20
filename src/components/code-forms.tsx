"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { CodeSlots } from "./code-slots";
import { BusyButton } from "./busy-button";

type Reply = { error: { message?: string; code?: string; status: number } | null };
const explain = (error: NonNullable<Reply["error"]>) =>
  error.status === 429 ? "Too many tries. Wait a minute, then try again."
    : /OTP/.test(error.code ?? "") ? (error.code === "OTP_EXPIRED" ? "That code has run out. Send a new one." : error.code === "TOO_MANY_ATTEMPTS" ? "Too many wrong codes. Send a new one." : "That code isn't right. Check the email and try again.")
      : error.message || "We couldn't connect. Please try again.";
const attempt = (request: Promise<Reply>) => request.catch((): Reply => ({ error: { status: 0 } }));

const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{text}</p> : null);

function CodeField() {
  const [code, setCode] = useState("");
  return (
    <label className="block">
      <span className="block pb-1 font-bold">6-digit code</span>
      <CodeSlots length={6} clean={(t) => t.replace(/\D/g, "")} value={code} onChange={setCode} name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="The 6 digits from the email" />
    </label>
  );
}

function SendAgain({ send }: { send: () => Promise<Reply> }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");
  return (
    <div className="text-center text-base text-soft">
      {error && <Problem text={error} />}
      {state === "sent" ? "New code sent. Check your spam folder too." : (
        <>No email yet? <button type="button" className="link ml-1" disabled={state === "busy"} onClick={async () => {
          setState("busy"); setError("");
          const { error } = await attempt(send());
          if (error) setError(explain(error));
          setState(error ? "idle" : "sent");
        }}>Send a new code</button></>
      )}
    </div>
  );
}

/** Confirms that the email address belongs to the teacher. */
export function ConfirmEmail({ email, onDone }: { email: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form className="space-y-4 pt-5" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      const { error } = await attempt(authClient.emailOtp.verifyEmail({ email, otp: String(new FormData(e.currentTarget).get("code")) }));
      if (!error) return onDone();
      setError(explain(error)); setBusy(false);
    }}>
      <CodeField />
      <Problem text={error} />
      <BusyButton busy={busy} className="w-full">Confirm my email</BusyButton>
      <SendAgain send={() => authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" })} />
    </form>
  );
}

/** Forgot password: ask for a code, then use it to choose a new password. */
export function ResetPassword({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = () => authClient.emailOtp.requestPasswordReset({ email });

  async function submit(form: FormData) {
    setBusy(true); setError("");
    if (!sent) {
      const { error } = await attempt(request());
      if (error) setError(explain(error)); else setSent(true);
      return setBusy(false);
    }
    const password = String(form.get("password"));
    let { error } = await attempt(authClient.emailOtp.resetPassword({ email, otp: String(form.get("code")), password }));
    if (!error) ({ error } = await attempt(authClient.signIn.email({ email, password })));
    if (!error) return onDone();
    setError(explain(error)); setBusy(false);
  }

  return (
    <>
      <h1 className="text-3xl font-bold">{sent ? "Check your email" : "Forgot your password?"}</h1>
      <p className="pt-2 text-soft">{sent ? <>If <b className="wrap-anywhere">{email}</b> has an account, we just sent it a code.</> : "Type your email and we'll send you a code to choose a new one."}</p>
      <form className="space-y-4 pt-5" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
        {sent ? (
          <>
            <CodeField />
            <label className="block">
              <span className="block pb-1 font-bold">New password</span>
              <input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" className="field" />
              <span className="block pt-1 text-base text-soft">At least 10 characters</span>
            </label>
          </>
        ) : (
          <label className="block">
            <span className="block pb-1 font-bold">Email</span>
            <input type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          </label>
        )}
        <Problem text={error} />
        <BusyButton busy={busy} className="w-full">{sent ? "Save my new password" : "Send me a code"}</BusyButton>
        {sent && <SendAgain send={request} />}
      </form>
      <p className="pt-5 text-center"><button className="link" onClick={onBack}>Back to log in</button></p>
    </>
  );
}
