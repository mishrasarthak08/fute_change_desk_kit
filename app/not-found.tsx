// Shown for unknown URLs and for anything outside the user's organisation (the server returns
// "not found" rather than revealing that it exists).
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PlanSheet } from "@/components/plan-sheet";
import { button, Eyebrow } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center px-5 py-16">
      <div className="grid max-w-3xl items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <PlanSheet className="w-full max-w-xs" />
        <div>
          <Eyebrow>Error 404</Eyebrow>
          <h1 className="mt-3 font-display text-[40px] leading-[1.05] tracking-[-0.02em] text-balance sm:text-5xl">This page is not on the plans</h1>
          <p className="mt-4 text-muted">It does not exist, or your account does not have access to it.</p>
          <Link href="/overview" className={`${button.base} ${button.secondary} mt-7`}>
            <ArrowLeft aria-hidden className="size-4" /> Back to overview
          </Link>
        </div>
      </div>
    </main>
  );
}
