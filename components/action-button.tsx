"use client";

// A button that POSTs to an API URL, shows a spinner while waiting, a toast with the result,
// and refreshes the page.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

type Props = {
  url: string;
  label: string;
  busyLabel: string;
  success: string;
  variant?: "primary" | "secondary";
  icon?: React.ReactNode;
};

export function ActionButton({ url, label, busyLabel, success, variant = "primary", icon }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setBusy(true);
    setError("");
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(body.message ?? "Request failed.");
      toast(body.message ?? "Request failed.", "error");
    } else if (body.comparison?.status === "FAILED") {
      toast(`Comparison failed: ${body.comparison.lastError}`, "error");
    } else {
      toast(success);
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button onClick={onClick} disabled={busy} className={`${button.base} ${button[variant]}`}>
        {busy ? <Spinner /> : icon}
        {busy ? busyLabel : label}
      </button>
      {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    </span>
  );
}
