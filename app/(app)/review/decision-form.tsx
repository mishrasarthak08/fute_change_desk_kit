"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = { changeId: string; commentOnApprove: boolean; commentOnReject: boolean };

export function DecisionForm({ changeId, commentOnApprove, commentOnReject }: Props) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/changes/${changeId}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, comment }),
    });
    setBusy(false);
    if (response.ok) {
      router.refresh();
    } else {
      const body = await response.json().catch(() => ({}));
      setError(body.message ?? "Could not save the decision.");
    }
  }

  const hint = [commentOnApprove && "approve", commentOnReject && "reject"].filter(Boolean).join(" and ");

  return (
    <div className="mt-3 space-y-2">
      <label className="block text-sm">
        <span className="font-medium">Comment</span>
        {hint && <span className="text-gray-600"> (required to {hint})</span>}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded border border-gray-400 px-2 py-1"
        />
      </label>
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => submit("APPROVED")} className="rounded bg-green-800 px-3 py-1 text-sm text-white disabled:opacity-60">
          Approve
        </button>
        <button disabled={busy} onClick={() => submit("REJECTED")} className="rounded bg-red-800 px-3 py-1 text-sm text-white disabled:opacity-60">
          Reject
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
