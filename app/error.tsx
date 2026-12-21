"use client";

// Shown when a page throws an unexpected error, instead of a blank screen.
import { RotateCcw } from "lucide-react";
import { PlanSheet } from "@/components/plan-sheet";
import { button, Eyebrow } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-16">
      <div className="grid max-w-3xl items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <PlanSheet className="w-full max-w-xs" />
        <div>
          <Eyebrow>Something went wrong</Eyebrow>
          <h1 className="mt-3 font-display text-[40px] leading-[1.05] tracking-[-0.02em] text-balance">This page could not be loaded</h1>
          <p className="mt-4 text-muted">Nothing was changed. Try again, and if it keeps happening, reload the page.</p>
          <button onClick={reset} className={`${button.base} ${button.secondary} mt-7`}>
            <RotateCcw aria-hidden className="size-4" /> Try again
          </button>
        </div>
      </div>
    </main>
  );
}
