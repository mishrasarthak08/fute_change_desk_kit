"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/ui";

export function LogoutButton({ onNight = false }: { onNight?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }
  return (
    <button
      onClick={logout}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors duration-200 disabled:opacity-60 ${
        onNight ? "text-night-muted hover:bg-white/10 hover:text-white" : "text-muted hover:bg-sunken hover:text-ink"
      }`}
    >
      {busy ? <Spinner /> : <LogOut aria-hidden className="size-4" />}
      Log out
    </button>
  );
}
