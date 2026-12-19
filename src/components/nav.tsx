"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HoldButton } from "./effects";
import { Logo3D } from "./logo-3d";
import { authClient } from "@/lib/auth-client";

/** On every page, and it stays at the top while scrolling. `null` means nobody is signed in. */
export function Nav({ teacher }: { teacher: null | { name: string; isGuest: boolean; isAdmin: boolean } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const leave = async () => {
    await authClient.signOut();
    window.location.assign("/");
  };
  const tabs = [
    { href: "/", label: "Wrong on Purpose", active: path === "/", home: true },
    { href: "/setup", label: "Practice", active: /^\/(setup|practice|class|weak-spots)/.test(path) },
    { href: "/dashboard", label: "Score report", active: /^\/(dashboard|report)/.test(path) },
    { href: "/credits", label: "Credits", active: path === "/credits", wide: true },
  ];

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-line bg-white">
      <div className="wrap flex h-16 items-center justify-between gap-2">
        <nav className="flex rounded-full border-2 border-ink bg-white p-0.5" aria-label="Main">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              draggable={false}
              aria-current={t.active ? "page" : undefined}
              className={`group relative flex h-11 items-center rounded-full font-bold whitespace-nowrap ${"home" in t ? "px-2 font-display sm:pr-5" : "px-2.5 sm:px-5"} ${"wide" in t ? "max-[520px]:hidden" : !teacher && t.href === "/dashboard" ? "max-[388px]:hidden" : ""}`}
            >
              {t.active
                ? <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-desk" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                : <span className="absolute inset-0 rounded-full bg-mark opacity-0 transition-opacity group-hover:opacity-100" />}
              {"home" in t && <Logo3D width={38} className="relative sm:mr-2" />}
              <span className={`relative ${"home" in t ? "max-[720px]:sr-only" : ""}`}>{t.label}</span>
            </Link>
          ))}
        </nav>
          {!teacher && path !== "/login" && <Link href="/login?mode=login" className="flex h-12 items-center rounded-full bg-ink px-3 font-bold whitespace-nowrap text-white sm:px-6">Log in</Link>}
          {teacher && <div ref={menu} className="relative">
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label="Account menu"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-ink font-bold text-white"
            >
              {teacher.isGuest ? "G" : teacher.name.trim().charAt(0).toUpperCase()}
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 z-30 mt-2 w-60 origin-top-right rounded-xl border-2 border-line bg-white p-2 shadow-xl space-y-2"
                >
                  <p className="truncate px-3 py-2 text-soft">{teacher.name}</p>
                  <Link href="/credits" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark min-[521px]:hidden">Credits</Link>
                  {teacher.isGuest && (
                    <Link href="/login?save=1" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark">Create a free account</Link>
                  )}
                  {teacher.isAdmin && <Link href="/admin" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark">All accounts</Link>}
                  {!teacher.isGuest && <Link href="/account" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark">Your account</Link>}
                  {teacher.isGuest ? (
                    <HoldButton onConfirm={leave} className="block w-full rounded-lg border-2 border-ink px-3 py-2 text-left font-bold hover:bg-mark">
                      Hold to end session
                      <span className="block text-base font-normal text-soft">Your practice will be lost</span>
                    </HoldButton>
                  ) : (
                    <button onClick={leave} className="block w-full rounded-lg border-2 border-ink px-3 py-2 text-left font-bold hover:bg-mark">Log out</button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>}
      </div>
    </header>
  );
}
