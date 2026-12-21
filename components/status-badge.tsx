// One badge for every status in the app, so colours mean the same thing everywhere:
// pending = amber, approved/succeeded = green, rejected/failed = red, running = blue (pulsing).
import { CircleCheck, CircleDashed, CircleX, Clock, LoaderCircle, type LucideIcon } from "lucide-react";

type Status = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED";

const STYLES: Record<Status, { label: string; icon: LucideIcon; className: string }> = {
  PENDING_REVIEW: { label: "Pending review", icon: Clock, className: "bg-amber-50 text-amber-800 border-amber-200" },
  PENDING: { label: "Queued", icon: CircleDashed, className: "bg-amber-50 text-amber-800 border-amber-200" },
  APPROVED: { label: "Approved", icon: CircleCheck, className: "bg-green-50 text-green-800 border-green-200" },
  SUCCEEDED: { label: "Succeeded", icon: CircleCheck, className: "bg-green-50 text-green-800 border-green-200" },
  REJECTED: { label: "Rejected", icon: CircleX, className: "bg-red-50 text-red-800 border-red-200" },
  FAILED: { label: "Failed", icon: CircleX, className: "bg-red-50 text-red-800 border-red-200" },
  RUNNING: { label: "Running", icon: LoaderCircle, className: "bg-blue-50 text-blue-800 border-blue-200 animate-soft-pulse" },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon, className } = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}>
      <Icon aria-hidden className={`size-3.5 ${status === "RUNNING" ? "animate-spin" : ""}`} />
      {label}
    </span>
  );
}
