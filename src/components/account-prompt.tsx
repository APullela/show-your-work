"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Avatar } from "./avatar";

/** Set when someone picks "Try it as a guest", so the next page doesn't ask again straight away. */
export const JUST_CHOSE_GUEST = "just_chose_guest";

/** Pops up every time the page opens, for anyone who isn't signed in to an account. */
export function AccountPrompt({ isGuest, known }: { isGuest: boolean; known: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const skip = isGuest && sessionStorage.getItem(JUST_CHOSE_GUEST);
    // Cleared a moment later, because React runs effects twice in development.
    const timer = setTimeout(() => sessionStorage.removeItem(JUST_CHOSE_GUEST), 500);
    if (!skip && !dialog.current?.open) dialog.current?.showModal();
    return () => clearTimeout(timer);
  }, [isGuest]);

  const close = () => dialog.current?.close();
  const signUp = isGuest ? "/login?save=1" : "/login?mode=signup";
  const logIn = "/login?mode=login";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="account-prompt"
      className="prompt m-auto w-[calc(100%-2.5rem)] max-w-md rounded-3xl border-2 border-ink bg-white p-7 text-center text-ink shadow-2xl sm:p-9"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex justify-center -space-x-3 pb-4" aria-hidden>
        {["Maya", "Jordan", "Owen"].map((n) => <span key={n} className="rounded-full border-4 border-white"><Avatar name={n} mood="happy" size={60} /></span>)}
      </div>
      <h2 id="account-prompt" className="text-3xl font-bold">{known ? "Welcome back" : "Create your free account"}</h2>
      <p className="pt-3 text-lg">{known ? "Log in to see your score reports and pick up where you left off." : "It gets you new questions written by AI, and saves your score report. We can't do either without one."}</p>
      {isGuest && !known && <p className="pt-1 text-soft">Your guest practice will come with you.</p>}
      <Link href={known ? logIn : signUp} className="btn mt-6 w-full text-lg">{known ? "Log in" : "Create a free account"}</Link>
      <div className="flex flex-wrap justify-center gap-3 pt-4">
        <Link href={known ? signUp : logIn} className="link">{known ? "Create a new account" : "I have an account"}</Link>
        <button type="button" className="link" onClick={close}>Not now</button>
      </div>
    </dialog>
  );
}
