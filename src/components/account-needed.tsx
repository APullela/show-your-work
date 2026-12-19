import Link from "next/link";
import { Avatar } from "./avatar";

/** Shown to guests in place of a score report. */
export function AccountNeeded({ reportId, helped = 0 }: { reportId?: string; helped?: number }) {
  return (
    <main className="dots grid grow place-items-center bg-desk px-5 py-12">
      <div className="w-full max-w-lg rounded-3xl bg-white p-7 text-center shadow-xl sm:p-10">
        <div className="flex justify-center -space-x-3 pb-5" aria-hidden>
          {["Maya", "Jordan", "Owen"].map((n) => <span key={n} className="rounded-full border-4 border-white"><Avatar name={n} mood="happy" size={64} /></span>)}
        </div>
        <h1 className="text-3xl font-bold">{helped ? "Nice work! Want your score report?" : "Score reports need a free account"}</h1>
        <p className="pt-4 text-lg">We can&apos;t create or save a score report without a free account.</p>
        <p className="pt-2 text-soft">{helped ? `Sign up now and the ${helped === 1 ? "student" : `${helped} students`} you just helped will be in your report.` : "You can keep practicing as a guest. If you sign up before you leave, your practice so far will be in your report."}</p>
        <Link href={`/login?save=1${reportId ? `&report=${reportId}` : ""}`} className="btn mt-7 w-full text-lg">Create a free account</Link>
        <p className="pt-5"><Link href="/setup" className="link">Keep practicing as a guest</Link></p>
      </div>
    </main>
  );
}
