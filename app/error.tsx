"use client";

// Shown when a page throws an unexpected error, instead of a blank screen.
import { RotateCcw, TriangleAlert } from "lucide-react";
import { button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-5">
      <div className="max-w-md text-center">
        <TriangleAlert aria-hidden className="mx-auto size-8 text-faint" strokeWidth={1.5} />
        <h1 className="mt-4 font-display text-3xl font-medium">Something went wrong</h1>
        <p className="mt-2 text-muted">The page could not be loaded. Please try again.</p>
        <button onClick={reset} className={`${button.base} ${button.secondary} mt-6`}>
          <RotateCcw aria-hidden className="size-4" /> Try again
        </button>
      </div>
    </main>
  );
}
