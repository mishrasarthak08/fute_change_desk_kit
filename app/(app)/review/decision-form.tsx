"use client";

// The decision bar pinned to the bottom of the review desk. It posts to the decision API; the
// server checks the role, the organisation and the comment rule. The "required" hint below only
// mirrors the org config so the reviewer knows before they click.
import { Check, X } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

export type Decision = "APPROVED" | "REJECTED";

type Props = {
  changeId: string;
  field: string;
  commentOnApprove: boolean;
  commentOnReject: boolean;
  onDecided: (decision: Decision) => void;
};

export function DecisionForm({ changeId, field, commentOnApprove, commentOnReject, onDecided }: Props) {
  const toast = useToast();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<Decision | null>(null);

  async function submit(decision: Decision) {
    setBusy(decision);
    setError("");
    const response = await fetch(`/api/changes/${changeId}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, comment }),
    });
    setBusy(null);
    if (response.ok) {
      toast(`${field}: ${decision === "APPROVED" ? "approved" : "rejected"}.`);
      onDecided(decision);
    } else {
      const body = await response.json().catch(() => ({}));
      const message = body.message ?? "Could not save the decision.";
      setError(message);
      toast(message, "error");
    }
  }

  const required = [commentOnApprove && "approve", commentOnReject && "reject"].filter(Boolean).join(" and ");
  const commentId = `comment-${changeId}`;

  return (
    <div className="sticky bottom-0 z-10 -mx-1 mt-12 border-t border-line bg-canvas px-1 pt-4 pb-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label htmlFor={commentId} className="block min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm font-medium">
            Comment
            {required && (
              <span className="rounded-full bg-[var(--brand-tint)] px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-[var(--brand)] uppercase">
                Comment required to {required}
              </span>
            )}
          </span>
          <textarea
            id={commentId}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={1}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${commentId}-error` : undefined}
            placeholder="Why are you approving or rejecting this?"
            className="mt-1.5 block min-h-10 w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-sm transition-colors duration-200 placeholder:text-faint hover:border-faint focus:border-[var(--brand)] focus:outline-none aria-invalid:border-red-700"
          />
        </label>
        <div className="flex gap-2">
          <button disabled={busy !== null} onClick={() => submit("APPROVED")} className={`${button.base} ${button.primary} h-10 flex-1 sm:flex-none`}>
            {busy === "APPROVED" ? <Spinner /> : <Check aria-hidden className="size-4" />}
            Approve
          </button>
          <button disabled={busy !== null} onClick={() => submit("REJECTED")} className={`${button.base} ${button.danger} h-10 flex-1 sm:flex-none`}>
            {busy === "REJECTED" ? <Spinner /> : <X aria-hidden className="size-4" />}
            Reject
          </button>
        </div>
      </div>
      {error && (
        <p id={`${commentId}-error`} role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
