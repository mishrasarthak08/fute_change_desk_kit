"use client";

// Opening /alerts marks every alert as seen in this browser: it stores the time in a cookie
// (read by alertsSeenAt() in lib/page-helpers.ts) and tells the sidebar to clear its badge.
// The page has already worked out which alerts were new before this runs.
import { useEffect } from "react";
import { ALERTS_SEEN_EVENT } from "@/components/sidebar-nav";

export function MarkAlertsSeen({ cookieName }: { cookieName: string }) {
  useEffect(() => {
    document.cookie = `${cookieName}=${new Date().toISOString()}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new Event(ALERTS_SEEN_EVENT));
  }, [cookieName]);
  return null;
}
