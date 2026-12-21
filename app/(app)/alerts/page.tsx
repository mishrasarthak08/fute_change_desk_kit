// Alerts inbox: approved changes that affect the user's department. New ones (since this
// browser last opened the page) have a brand dot and bold text. Each opens its entry in the feed.
import { ChevronRight } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { listAlerts } from "@/lib/changes";
import { alertsSeenAt, alertsSeenCookie, relativeTime } from "@/lib/page-helpers";
import { departmentsForRole } from "@/lib/permissions";
import { DepartmentChip, EmptyState, PageHeader, SectionLabel } from "@/components/ui";
import { MarkAlertsSeen } from "./mark-seen";

type AlertRow = Awaited<ReturnType<typeof listAlerts>>[number];

function AlertList({ alerts, unread }: { alerts: AlertRow[]; unread: boolean }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper">
      {alerts.map((alert) => (
        <li key={alert.id}>
          {/* A plain <a>, not <Link>: a full load sets CSS :target, which tints the entry in the feed. */}
          <a href={`/feed#change-${alert.changeItemId}`} className="group flex items-start gap-4 px-5 py-4 transition-colors duration-200 hover:bg-sunken/60">
            <span aria-hidden className={`mt-2 size-2 shrink-0 rounded-full ${unread ? "bg-[var(--brand)]" : ""}`} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <DepartmentChip department={alert.department} />
                <span className="text-sm text-muted">{alert.project.name}</span>
                <span className="ml-auto font-mono text-xs text-muted">{relativeTime(alert.createdAt)}</span>
              </span>
              <span className={`mt-1.5 block ${unread ? "font-semibold" : "text-ink/85"}`}>
                {unread && <span className="sr-only">New: </span>}
                {alert.message}
              </span>
            </span>
            <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export default async function AlertsPage() {
  const user = await requirePageUser();
  const [alerts, seenAt] = await Promise.all([listAlerts(user), alertsSeenAt(user.id)]);
  const departments = departmentsForRole(user.role).map((d) => d.charAt(0) + d.slice(1).toLowerCase());
  const fresh = alerts.filter((a) => a.createdAt > seenAt);
  const earlier = alerts.filter((a) => a.createdAt <= seenAt);

  return (
    <>
      <MarkAlertsSeen cookieName={alertsSeenCookie(user.id)} />
      <PageHeader eyebrow="Inbox" title="Alerts" description={`Approved changes that affect ${departments.join(", ")}.`} />
      {alerts.length === 0 ? (
        <EmptyState>No alerts yet. One arrives here when a change that affects your department is approved.</EmptyState>
      ) : (
        <div className="max-w-3xl space-y-10">
          {fresh.length > 0 && (
            <section aria-label="New alerts">
              <SectionLabel>New · {fresh.length}</SectionLabel>
              <AlertList alerts={fresh} unread />
            </section>
          )}
          {earlier.length > 0 && (
            <section aria-label="Earlier alerts">
              <SectionLabel>Earlier</SectionLabel>
              <AlertList alerts={earlier} unread={false} />
            </section>
          )}
        </div>
      )}
    </>
  );
}
