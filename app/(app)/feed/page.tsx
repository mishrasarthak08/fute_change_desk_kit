import { requirePageUser } from "@/lib/auth";
import { listFeed } from "@/lib/changes";
import { formatDate } from "@/lib/page-helpers";

export default async function FeedPage() {
  const user = await requirePageUser();
  const changes = await listFeed(user);

  return (
    <section>
      <h1 className="text-xl font-semibold">Approved changes</h1>
      {changes.length === 0 ? (
        <p className="mt-4 text-gray-600">Nothing approved yet. Approved changes appear here, newest first.</p>
      ) : (
        <ul className="mt-4 divide-y border">
          {changes.map((change) => {
            const approval = change.decisions.find((d) => d.decision === "APPROVED");
            return (
              <li key={change.id} className="p-4">
                <p>
                  <strong>{change.project.name}</strong>: {change.field} changed from {change.oldValue} to{" "}
                  <strong>{change.newValue}</strong>
                </p>
                <p className="text-sm text-gray-600">
                  Approved by {approval?.reviewer.name ?? "unknown"}
                  {change.decidedAt && <>, {formatDate(change.decidedAt)}</>} · Departments: {change.departments.join(", ")}
                  {approval?.comment && <> · Comment: <q>{approval.comment}</q></>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
