import { requirePageUser } from "@/lib/auth";
import { listAlerts } from "@/lib/changes";
import { formatDate } from "@/lib/page-helpers";
import { departmentsForRole } from "@/lib/permissions";

export default async function AlertsPage() {
  const user = await requirePageUser();
  const alerts = await listAlerts(user);

  return (
    <section>
      <h1 className="text-xl font-semibold">Alerts</h1>
      <p className="text-sm text-gray-600">For departments: {departmentsForRole(user.role).join(", ")}</p>
      {alerts.length === 0 ? (
        <p className="mt-4 text-gray-600">No alerts. You will see one here when a change affecting your department is approved.</p>
      ) : (
        <ul className="mt-4 divide-y border">
          {alerts.map((alert) => (
            <li key={alert.id} className="p-4">
              <p>{alert.message}</p>
              <p className="text-sm text-gray-600">
                {alert.department} · {formatDate(alert.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
