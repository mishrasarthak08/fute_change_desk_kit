"use client";

// "Compare latest two versions" with a staged progress line while the request runs.
// The stages are timed (the API answers once, at the end), but each one names a real step the
// server performs: read both versions, ask the AI, check every quote against the documents.
import { Check, GitCompareArrows } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

const STEP_START_MS = [0, 700, 2600];

export function CompareButton({ projectId, from, to }: { projectId: string; from?: number; to?: number }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  const steps = [
    from && to ? `Reading version ${from} and ${to}` : "Reading the two latest versions",
    "Asking the AI for changes",
    "Checking every quote against the documents",
  ];

  useEffect(() => {
    if (!busy) return;
    const timers = STEP_START_MS.slice(1).map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [busy]);

  async function compare() {
    setBusy(true);
    setStep(0);
    setError("");
    const response = await fetch(`/api/projects/${projectId}/comparisons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(body.message ?? "Request failed.");
      toast(body.message ?? "Request failed.", "error");
    } else if (body.comparison?.status === "FAILED") {
      toast(`Comparison failed: ${body.comparison.lastError}`, "error");
    } else {
      toast("Comparison finished. The changes are on the review desk.");
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {/* Disabled until there are two versions (the API also refuses, this just saves a click). */}
      <button onClick={compare} disabled={busy || !from} className={`${button.base} ${button.primary} w-full`}>
        {busy ? <Spinner /> : <GitCompareArrows aria-hidden className="size-4" />}
        {busy ? "Comparing..." : "Compare latest two versions"}
      </button>
      {!from && <p className="text-xs text-muted">Needs at least two versions.</p>}
      {busy && (
        <ol aria-live="polite" className="space-y-2 rounded-lg border border-line bg-paper p-4 text-sm">
          {steps.map((label, i) => (
            <li key={label} className={`flex items-center gap-2.5 transition-colors duration-300 ${i <= step ? "text-ink" : "text-faint"}`}>
              {i < step ? (
                <Check aria-hidden className="size-4 text-[var(--brand)]" />
              ) : i === step ? (
                <Spinner className="size-4 text-[var(--brand)]" />
              ) : (
                <span aria-hidden className="mx-1 size-2 rounded-full border border-faint" />
              )}
              {label}
            </li>
          ))}
        </ol>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
