"use client";
import { Nav } from "@/components/nav";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
    <Nav teacher={null} />
    <main className="grid grow place-items-center px-5 text-center">
      <div>
        <h1 className="text-4xl font-bold">Something went wrong</h1>
        <p className="py-5 text-lg text-soft">Your saved scores are safe. Please try again.</p>
        <button className="btn" onClick={reset}>Try again</button>
      </div>
    </main>
    </>
  );
}
