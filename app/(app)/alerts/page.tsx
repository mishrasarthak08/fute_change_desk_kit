import { BellOff, ChevronRight } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { listAlerts } from "@/lib/changes";
import { departmentsForRole } from "@/lib/permissions";
import { DepartmentChip, EmptyState, PageHeader } from "@/components/ui";

const day = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const time = (date: Date) => date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default async function AlertsPage() {
  const user = await requirePageUser();
  const alerts = await listAlerts(user);
  const departments = departmentsForRole(user.role).map((d) => d.charAt(0) + d.slice(1).toLowerCase());

  // Group by calendar day (UTC), keeping newest first.
  const groups = new Map<string, typeof alerts>();
  for (const alert of alerts) {
    const key = day(alert.createdAt);
    groups.set(key, [...(groups.get(key) ?? []), alert]);
  }

  return (
    <>
      <PageHeader title="Alerts" description={`Approved changes that affect ${departments.join(", ")}.`} />
      {alerts.length === 0 ? (
        <EmptyState icon={BellOff}>No alerts. You will see one here when a change affecting your department is approved.</EmptyState>
      ) : (
        <div className="max-w-3xl space-y-8">
          {[...groups].map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-3 text-sm font-semibold text-muted">{date}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                {items.map((alert) => (
                  <li key={alert.id}>
                    <Link
                      href={`/feed#change-${alert.changeItemId}`}
                      className="flex items-start gap-4 px-5 py-4 transition-colors duration-150 hover:bg-sunken/60"
                    >
                      <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-[var(--brand)]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <DepartmentChip department={alert.department} />
                          <span className="text-sm text-muted">{alert.project.name}</span>
                          <span className="tabular ml-auto text-xs text-muted">{time(alert.createdAt)}</span>
                        </div>
                        <p className="mt-1.5">{alert.message}</p>
                      </div>
                      <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
