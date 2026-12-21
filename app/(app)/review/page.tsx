import { ChangeBadges } from "@/components/change-badges";
import { requirePageUser } from "@/lib/auth";
import { changeFiltersSchema, listChanges } from "@/lib/changes";
import { formatDate } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";
import { DecisionForm } from "./decision-form";

type SearchParams = Promise<Record<string, string | undefined>>;

export default async function ReviewPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageUser();
  if (!can(user, "viewPendingChanges")) {
    return <p className="text-red-700">Your role cannot review changes. See the Feed for approved changes.</p>;
  }

  const params = await searchParams;
  // Default view: pending changes. "all" shows every status.
  const status = params.status ?? "PENDING_REVIEW";
  const parsed = changeFiltersSchema.safeParse({
    status: status === "all" ? undefined : status,
    projectId: params.projectId || undefined,
  });
  const filters = parsed.success ? parsed.data : {};
  const [changes, projects] = await Promise.all([listChanges(user, filters), listProjectsForUser(user)]);
  const canDecide = can(user, "approveChange");
  const { requireCommentOnApprove, requireCommentOnReject } = user.org.settings.approval;

  return (
    <section>
      <h1 className="text-xl font-semibold">Review changes</h1>

      <form className="mt-3 flex flex-wrap items-end gap-3 text-sm">
        <label>
          <span className="block font-medium">Status</span>
          <select name="status" defaultValue={params.status ?? "PENDING_REVIEW"} className="rounded border border-gray-400 px-2 py-1">
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="all">All</option>
          </select>
        </label>
        <label>
          <span className="block font-medium">Project</span>
          <select name="projectId" defaultValue={params.projectId ?? ""} className="rounded border border-gray-400 px-2 py-1">
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <button className="rounded border border-gray-400 px-3 py-1">Filter</button>
      </form>

      {changes.length === 0 ? (
        <p className="mt-6 text-gray-600">No changes match these filters. Run a comparison on a project page to create some.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {changes.map((change) => (
            <li key={change.id} className="border p-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="font-semibold">{change.field}</h2>
                <span className="text-sm text-gray-600">{change.project.name}</span>
                <span className="text-sm font-medium">{change.status.replace("_", " ")}</span>
                <ChangeBadges change={change} />
              </div>
              <p className="mt-2">
                <span className="line-through">{change.oldValue}</span> → <strong>{change.newValue}</strong>
              </p>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="font-medium">Old version says</dt>
                <dd><q>{change.evidenceOld || "(not in old version)"}</q></dd>
                <dt className="font-medium">New version says</dt>
                <dd><q>{change.evidenceNew || "(not in new version)"}</q></dd>
                <dt className="font-medium">Departments</dt>
                <dd>{change.departments.join(", ")}</dd>
                <dt className="font-medium">Suggested action</dt>
                <dd>{change.suggestedAction}</dd>
                <dt className="font-medium">Why</dt>
                <dd>{change.rationale}</dd>
              </dl>

              {canDecide && change.status === "PENDING_REVIEW" && (
                <DecisionForm
                  changeId={change.id}
                  commentOnApprove={requireCommentOnApprove}
                  commentOnReject={requireCommentOnReject}
                />
              )}

              <details className="mt-3 text-sm">
                <summary className="cursor-pointer">Decision history ({change.decisions.length})</summary>
                {change.decisions.length === 0 ? (
                  <p className="mt-1 text-gray-600">No decisions yet.</p>
                ) : (
                  <ul className="mt-1 space-y-1">
                    {change.decisions.map((d) => (
                      <li key={d.id}>
                        {d.decision} by {d.reviewer.name}, {formatDate(d.createdAt)}
                        {d.comment && <>: <q>{d.comment}</q></>}
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
