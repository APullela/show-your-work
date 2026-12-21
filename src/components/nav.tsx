"use client";
import { NAME } from "@/lib/site";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HoldButton } from "./effects";
import { Logo3D } from "./logo-3d";
import { clearDraft } from "@/lib/draft";
import { authClient } from "@/lib/auth-client";
import { PenPicker } from "./pen-picker";

/** On every page, and it stays at the top while scrolling. `null` means nobody is signed in. */
export function Nav({ teacher }: { teacher: null | { name: string; isGuest: boolean; isAdmin: boolean } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLElement>(null);
  const [clicked, setClicked] = useState<string | null>(null);
  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setClicked(null);
  }
  const [mark, setMark] = useState<{ x: number; width: number } | null>(null);
  const leave = async () => {
    clearDraft();
    await authClient.signOut();
    // A full reload, so nothing from the old session stays in memory
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  };
  const tabs = [
    { href: "/", label: NAME, active: path === "/", home: true },
    { href: "/setup", label: "Practice", active: /^\/(setup|today|practice|my-lesson|mistakes|live|warm-up|student|class|weak-spots)/.test(path) },
    { href: teacher ? "/dashboard" : "/sample-report", label: "Score report", active: /^\/(sample-report|dashboard|report|notebook|worksheet)/.test(path) },
    { href: "/how-it-works", label: "How it works", active: path === "/how-it-works", widest: true },
    { href: "/credits", label: "Credits", active: path === "/credits", wide: true },
  ];
  // A clicked tab lights up right away, before its page has loaded.
  const current = clicked ?? tabs.find((t) => t.active)?.href;

  useLayoutEffect(() => {
    const measure = () => {
      const tab = row.current?.querySelector<HTMLElement>("[data-current]");
      setMark(tab?.offsetWidth ? { x: tab.offsetLeft, width: tab.offsetWidth } : null);
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(row.current!);
    return () => watcher.disconnect();
  }, [current]);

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
    <header className="no-print pointer-events-none sticky top-0 low:relative z-40 -mb-22 h-22 pt-3">
      <div className="wrap">
        <div className="pointer-events-auto flex h-16 items-center justify-between gap-1 rounded-full border-2 border-ink bg-white px-1.5 shadow-[-3px_4px_0_var(--color-ink)]">
        <nav ref={row} className="relative flex grow items-center sm:gap-1" aria-label="Main">
          {mark && <span aria-hidden className="absolute inset-y-0 left-0 z-1 rounded-full bg-desk transition-[transform,width] duration-300 ease-out motion-reduce:transition-none" style={{ width: mark.width, transform: `translateX(${mark.x}px)` }} />}
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              draggable={false}
              // These load ahead of time, so they open at once. Practice and the score report change with every round, so they're always fetched fresh.
              prefetch={/^\/($|how|credits|sample)/.test(t.href) ? true : undefined}
              onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setClicked(t.href); }}
              aria-current={t.active ? "page" : undefined}
              data-current={t.href === current || undefined}
              className={`relative flex h-12 items-center rounded-full font-bold whitespace-nowrap before:absolute before:inset-0 before:rounded-full ${t.href === current && !mark ? "before:bg-desk" : "before:transition-colors hover:before:bg-mark"} ${"home" in t ? "mr-auto px-2 max-[350px]:px-0.5 font-display text-lg sm:pr-5 sm:pl-3" : "px-2.5 max-[350px]:px-1.5 max-[350px]:text-base sm:px-5"} ${"widest" in t ? "max-[900px]:hidden" : "wide" in t ? "max-[600px]:hidden" : !teacher && t.href === "/sample-report" ? "max-[400px]:hidden" : ""}`}
            >
              {/* The sliding pill goes between a tab's own hover color and its words. If it were under both, the hover color would fade to white for a moment. */}
              <span className="relative z-2 flex items-center">
                {"home" in t && <Logo3D width={38} className="sm:mr-2.5" />}
                <span className={"home" in t ? "max-[760px]:sr-only" : ""}>{t.label}</span>
              </span>
            </Link>
          ))}
        </nav>
          {!teacher && path !== "/login" && <Link href="/login?mode=login" className="flex h-12 items-center shrink-0 rounded-full bg-ink px-3.5 font-bold whitespace-nowrap text-white sm:px-6">Log in</Link>}
          {teacher && <div ref={menu} className="relative">
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label="Account menu"
              className={teacher.isGuest ? "visitor-tag" : "teacher-apple"}
            >
              {teacher.isGuest ? (
                // Guests wear a visitor sticker, like the ones from a school's front office
                <><span className="visitor-hello" aria-hidden>Hello</span><span className="visitor-name hand-quick" aria-hidden>Guest</span><span className="visitor-g" aria-hidden>G</span></>
              ) : (
                // Teachers get an apple, with their initial on it
                <><span className="apple-stem" aria-hidden /><span className="apple-leaf" aria-hidden /><span className="apple-shine" aria-hidden /><span className="relative">{teacher.name.trim().charAt(0).toUpperCase()}</span></>
              )}
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 z-30 mt-4 w-60 origin-top-right rounded-xl border-2 border-line bg-white p-2 shadow-xl space-y-2"
                >
                  <p className="truncate px-3 py-2 text-soft">{teacher.name}</p>
                  <PenPicker />
                  <Link href="/how-it-works" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark min-[901px]:hidden">How it works</Link>
                  <Link href="/credits" className="block rounded-lg border-2 border-ink px-3 py-2 font-bold hover:bg-mark min-[601px]:hidden">Credits</Link>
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
      </div>
    </header>
  );
}
