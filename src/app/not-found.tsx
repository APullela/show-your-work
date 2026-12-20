import Link from "next/link";

export default function NotFound() {
  return (
    <>
    <main className="under-nav grid grow place-items-center bg-desk px-5 text-center">
      <div>
        <h1 className="text-5xl font-extrabold">This page is wrong, but not on purpose</h1>
        <p className="py-5 text-lg">It may have moved, or it belongs to another teacher.</p>
        <Link href="/" className="btn">Go home</Link>
      </div>
    </main>
    </>
  );
}
