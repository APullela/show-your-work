"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
    <main className="under-nav grid grow place-items-center px-5 text-center">
      <div>
        <h1 className="text-4xl font-bold">Something went wrong</h1>
        <p className="py-5 text-lg text-soft">Your saved scores are safe. Please try again.</p>
        <button className="btn" onClick={reset}>Try again</button>
      </div>
    </main>
    </>
  );
}
