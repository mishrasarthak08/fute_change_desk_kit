"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

type Props = { changeId: string; field: string; commentOnApprove: boolean; commentOnReject: boolean };

export function DecisionForm({ changeId, field, commentOnApprove, commentOnReject }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"APPROVED" | "REJECTED" | null>(null);

  async function submit(decision: "APPROVED" | "REJECTED") {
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
      router.refresh();
    } else {
      const body = await response.json().catch(() => ({}));
      const message = body.message ?? "Could not save the decision.";
      setError(message);
      toast(message, "error");
    }
  }

  const hint = [commentOnApprove && "approve", commentOnReject && "reject"].filter(Boolean).join(" and ");
  const commentId = `comment-${changeId}`;

  return (
    <div className="space-y-3">
      <label htmlFor={commentId} className="block text-sm font-medium">
        Comment
        {hint && <span className="font-normal text-muted"> (required to {hint})</span>}
      </label>
      <textarea
        id={commentId}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        placeholder="Why are you approving or rejecting this?"
        className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm transition-colors duration-150 placeholder:text-faint hover:border-faint focus:border-[var(--brand)] focus:outline-none"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={busy !== null} onClick={() => submit("APPROVED")} className={`${button.base} ${button.primary}`}>
          {busy === "APPROVED" ? <Spinner /> : <Check aria-hidden className="size-4" />}
          Approve
        </button>
        <button disabled={busy !== null} onClick={() => submit("REJECTED")} className={`${button.base} ${button.danger}`}>
          {busy === "REJECTED" ? <Spinner /> : <X aria-hidden className="size-4" />}
          Reject
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
