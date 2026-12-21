"use client";

// Shown when a page throws an unexpected error, instead of a blank screen.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto mt-24 max-w-md px-4">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-gray-700">The page could not be loaded. Please try again.</p>
      <button onClick={reset} className="mt-4 rounded border border-gray-400 px-3 py-1">Try again</button>
    </main>
  );
}
