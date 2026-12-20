import Link from "next/link";

/** Says that what's on the page is an example, and how to get your own. */
export function ExampleNote({ title, isGuest, toUse, toFill }: { title: string; isGuest: boolean; /** Finishes "Make a free account" */ toUse: string; /** Finishes "Help a student" */ toFill: string }) {
  return (
    <p className="no-print panel mb-8 max-w-3xl bg-white px-5 py-4 leading-loose">
      <b>{title}</b> <Link href={isGuest ? "/login?save=1" : "/setup"} className="link">{isGuest ? "Make a free account" : "Help a student"}</Link> {isGuest ? toUse : toFill}
    </p>
  );
}
