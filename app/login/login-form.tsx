"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { button, Spinner } from "@/components/ui";

const input =
  "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-ink transition-colors duration-150 placeholder:text-faint hover:border-faint focus:border-[var(--brand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-soft)]";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    if (response.ok) {
      router.push("/projects");
      router.refresh();
    } else {
      setBusy(false);
      const body = await response.json().catch(() => ({}));
      setError(body.message ?? "Login failed.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="username" placeholder="name@company.com" className={input} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${button.base} ${button.primary} w-full py-2.5`}>
        {busy && <Spinner />}
        {busy ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
