"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HoldButton } from "./effects";
import { authClient } from "@/lib/auth-client";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold whitespace-nowrap">
      <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden className="shrink-0">
  <rect width="64" height="64" rx="15" fill="#1c1d3b"/>
  <path d="M15 17c9 8 24 22 34 31" stroke="#ff5470" strokeWidth="10" strokeLinecap="round" fill="none"/>
  <g transform="rotate(45 32 32)">
    <rect x="25" y="4" width="14" height="50" fill="#1c1d3b"/>
    <path d="M27 13V9a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v4z" fill="#ff9fb8"/>
    <path d="M27 13h10v4H27z" fill="#dfe3ec"/>
    <path d="M27 17h10v28H27z" fill="#ffd23f"/>
    <path d="M33.500 17H37v28h-3.500z" fill="#f2b705"/>
    <path d="M27 45h10l-5 12z" fill="#ffe3bd"/>
    <path d="M30.300 53h3.400L32 57z" fill="#fff"/>
  </g>
      </svg>
      <span className={compact ? "max-[480px]:sr-only" : ""}>Wrong on Purpose</span>
    </Link>
  );
}

export function Nav({ teacher }: { teacher: { name: string; isGuest: boolean; isAdmin: boolean } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const leave = async () => {
    await authClient.signOut();
    window.location.assign("/");
  };
  const tabs = [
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
    <header className="no-print border-b-2 border-line bg-white">
      <div className="wrap flex h-16 items-center justify-between gap-3">
        <Logo compact />
        <div className="flex items-center gap-2">
          <nav className="flex gap-1.5 sm:gap-2" aria-label="Main">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined} className={`relative rounded-full border-2 border-ink px-2.5 py-2 font-bold whitespace-nowrap sm:px-4 ${"wide" in t ? "max-[520px]:hidden" : ""}`}>
                {t.active && (
                  <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-desk" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{t.label}</span>
              </Link>
            ))}
          </nav>
          <div ref={menu} className="relative">
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label="Account menu"
              className="grid size-11 place-items-center rounded-full bg-ink font-bold text-white"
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
          </div>
        </div>
      </div>
    </header>
  );
}
