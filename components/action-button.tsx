"use client";

// A button that POSTs to an API URL, shows errors, and refreshes the page on success.
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ActionButton({ url, label, busyLabel }: { url: string; label: string; busyLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setBusy(true);
    setError("");
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    setBusy(false);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.message ?? "Request failed.");
    }
    router.refresh();
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button onClick={onClick} disabled={busy} className="rounded bg-gray-900 px-3 py-1 text-sm text-white disabled:opacity-60">
        {busy ? busyLabel : label}
      </button>
      {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    </span>
  );
}
