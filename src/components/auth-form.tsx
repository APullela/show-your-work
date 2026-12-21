"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { JUST_CHOSE_GUEST } from "./account-prompt";
import { HomeworkPeek } from "./homework-peek";
import { BusyButton } from "./busy-button";
import { ConfirmEmail, ResetPassword } from "./code-forms";

export function AuthForm({ saving, next, start, emailOn }: { saving: boolean; next: string; start: "login" | "signup"; emailOn: boolean }) {
  const [mode, setMode] = useState(start);
  const [busy, setBusy] = useState<"form" | "guest" | null>(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"form" | "code" | "reset">("form");
  const [address, setAddress] = useState("");
  const signup = mode === "signup";

  const remember = () => { document.cookie = "has_account=1; path=/; max-age=31536000; samesite=lax"; };
  const leave = () => window.location.assign(next);

  async function finish(which: "form" | "guest", request: Promise<{ error: { message?: string; status: number } | null }>) {
    setBusy(which);
    setError("");
    const { error } = await request.catch(() => ({ error: { message: undefined, status: 0 } }));
    if (!error) {
      if (which === "form") remember();
      if (which === "form" && signup && emailOn) return setStep("code");
      if (which === "guest") sessionStorage.setItem(JUST_CHOSE_GUEST, "1");
      return leave();
    }
    setBusy(null);
    if (error.status === 429) setError("Too many tries. Wait a minute, then try again.");
    else if (error.status === 401) setError("That email and password don't match.");
    else setError(error.message || "We couldn't connect. Please try again.");
  }

  if (step !== "form") {
    return (
      <Clipboard className="sm:p-9">
        {step === "reset" ? <ResetPassword onDone={() => { remember(); leave(); }} onBack={() => setStep("form")} /> : (
          <>
            <h1 className="text-3xl font-bold">Check your email</h1>
            <p className="pt-2 text-soft">Your account is ready. We sent a code to <b className="wrap-anywhere">{address}</b> to make sure it&apos;s yours.</p>
            <ConfirmEmail email={address} onDone={leave} />
            <p className="pt-5 text-center"><button className="link" onClick={leave}>Do this later</button></p>
          </>
        )}
      </Clipboard>
    );
  }

  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-7">
    <Clipboard className="sm:p-9 short:py-6!">
      <h1 className="text-3xl font-bold">{saving ? "Get your score report" : signup ? "Create your free account" : "Welcome back"}</h1>
      <p className="pt-2 text-soft">{saving && signup ? "It's free, and your practice so far comes with you." : signup ? "Get a score report after every session. Only you and the person who runs this site can see it, unless you share it." : "Log in to pick up where you left off."}</p>
      <form
        className="space-y-4 pt-6 short:space-y-3 short:pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const email = String(data.get("email"));
          const password = String(data.get("password"));
          setAddress(email);
          finish("form", signup ? authClient.signUp.email({ name: String(data.get("name")), email, password }) : authClient.signIn.email({ email, password }));
        }}
      >
        <AnimatePresence initial={false}>
          {signup && (
            <motion.label initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="block">
              <span className="block pb-1 font-bold">Your name</span>
              <input name="name" required maxLength={60} autoComplete="name" className="field" />
            </motion.label>
          )}
        </AnimatePresence>
        <label className="block">
          <span className="block pb-1 font-bold">Email</span>
          <input name="email" type="email" required autoComplete="email" className="field" />
        </label>
        <label className="block">
          <span className="block pb-1 font-bold">Password{signup && <span className="text-base font-normal text-soft">, at least 10 characters</span>}</span>
          <input name="password" type="password" required minLength={signup ? 10 : undefined} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} className="field" />
        </label>
        {!signup && emailOn && <button type="button" className="link" onClick={() => { setError(""); setStep("reset"); }}>Forgot password?</button>}
        {error && <p role="alert" className="rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
        <BusyButton busy={busy === "form"} disabled={busy !== null} className="w-full">{signup ? "Create account" : "Log in"}</BusyButton>
      </form>
      <p className="pt-5 text-center">
        {signup ? "Already have an account? " : "New here? "}
        <button className="link" onClick={() => { setMode(signup ? "login" : "signup"); setError(""); }}>{signup ? "Log in" : "Create an account"}</button>
      </p>
    </Clipboard>
      {!saving && (
        <div className="flex w-full max-w-md flex-col items-center lg:max-w-xs">
        <HomeworkPeek />
        <div className="pop-card relative w-full bg-[#8ec5ff] sm:p-9 lg:-mt-6 lg:rotate-2">
          <span aria-hidden className="absolute -top-3 left-1/2 hidden size-6 -translate-x-1/2 rounded-full border-2 border-ink bg-[#ff6f91] shadow-[-2px_2px_0_var(--color-ink)] lg:block" />
          <h2 className="text-2xl font-bold">Just looking?</h2>
          <p className="pt-2 pb-5">Help a student right now. We can&apos;t make or save a score report without a free account, though.</p>
          <BusyButton busy={busy === "guest"} disabled={busy !== null} className="w-full" onClick={() => finish("guest", authClient.signIn.anonymous())}>
            Try it as a guest
          </BusyButton>
        </div>
        </div>
      )}
    </div>
  );
}

/** The login form is the sign-in sheet on a clipboard, like the one at a school's front office. */
function Clipboard({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="clipboard w-full max-w-md">
      <svg className="clipboard-clip" viewBox="0 0 150 56" aria-hidden>
        <defs><linearGradient id="clip-metal" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f2f3f8" /><stop offset="0.55" stopColor="#c3c6d4" /><stop offset="1" stopColor="#9a9fb3" /></linearGradient></defs>
        <path d="M47 23C47 5 103 5 103 23" fill="none" stroke="#1c1d3b" strokeWidth="9" strokeLinecap="round" />
        <path d="M47 23C47 5 103 5 103 23" fill="none" stroke="#c3c6d4" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M15 22h120a7 7 0 0 1 6.7 9.1l-4.4 14.3a7 7 0 0 1-6.7 4.9H19.4a7 7 0 0 1-6.7-4.9L8.3 31.1A7 7 0 0 1 15 22Z" fill="url(#clip-metal)" stroke="#1c1d3b" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="61" y="30" width="28" height="10" rx="5" fill="#1c1d3b" />
        <path d="M21 28.5h30" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      </svg>
      <div className={`clipboard-paper ${className}`}>{children}</div>
    </div>
  );
}
