import { ArrowRight, History, Inbox, Lightbulb, Lock } from "lucide-react";
import { ChangeBadges } from "@/components/change-badges";
import { StatusBadge } from "@/components/status-badge";
import { Card, DepartmentChip, EmptyState, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { changeFiltersSchema, listChanges } from "@/lib/changes";
import { listComparisons } from "@/lib/comparisons";
import { formatDate } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";
import { DecisionForm } from "./decision-form";
import { FilterBar } from "./filter-bar";

type SearchParams = Promise<Record<string, string | undefined>>;

function Evidence({ label, quote, missing }: { label: string; quote: string; missing: string }) {
  return (
    <figure className="rounded-lg bg-sunken px-4 py-3">
      <figcaption className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</figcaption>
      <blockquote className="mt-1.5 font-display text-[15px] leading-relaxed">{quote ? <>&ldquo;{quote}&rdquo;</> : <span className="text-muted italic">{missing}</span>}</blockquote>
    </figure>
  );
}

export default async function ReviewPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageUser();
  if (!can(user, "viewPendingChanges")) {
    return (
      <>
        <PageHeader title="Review changes" description="Reviewers decide which detected changes are real." />
        <EmptyState icon={Lock}>Your role cannot review changes. See the Feed for approved changes.</EmptyState>
      </>
    );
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

  // Version numbers for the evidence labels ("Version 1", "Version 2").
  const projectIds = [...new Set(changes.map((c) => c.projectId))];
  const comparisons = (await Promise.all(projectIds.map((pid) => listComparisons(user, pid)))).flat();
  const versionsOf = new Map(comparisons.map((c) => [c.id, [c.fromVersion.versionNumber, c.toVersion.versionNumber]]));
  const pendingCount = changes.filter((c) => c.status === "PENDING_REVIEW").length;

  return (
    <>
      <PageHeader
        title="Review changes"
        description={
          canDecide
            ? "Check each change against its evidence, then approve or reject it."
            : "Changes found by AI comparisons. Reviewers approve or reject them."
        }
      >
        {status === "PENDING_REVIEW" && pendingCount > 0 && (
          <p className="tabular text-sm text-muted">{pendingCount} waiting for a decision</p>
        )}
      </PageHeader>

      <FilterBar status={status} projectId={params.projectId ?? ""} projects={projects} />

      {changes.length === 0 ? (
        <EmptyState icon={Inbox}>No changes match these filters. Run a comparison on a project page to create some.</EmptyState>
      ) : (
        <ul className="space-y-6">
          {changes.map((change) => {
            const [from, to] = versionsOf.get(change.comparisonId) ?? [];
            return (
              <li key={change.id} id={`change-${change.id}`}>
                <Card className="p-6 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-medium">{change.field}</h2>
                      <p className="mt-0.5 text-sm text-muted">{change.project.name}</p>
                    </div>
                    <StatusBadge status={change.status} />
                  </div>

                  <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
                    <span className="text-muted line-through decoration-faint">{change.oldValue}</span>
                    <ArrowRight aria-label="changed to" className="size-5 text-faint" />
                    <strong className="font-semibold">{change.newValue}</strong>
                  </p>

                  <div className="mt-3">
                    <ChangeBadges change={change} />
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    <Evidence label={from ? `Version ${from}` : "Older version"} quote={change.evidenceOld} missing="Not in this version" />
                    <Evidence label={to ? `Version ${to}` : "Newer version"} quote={change.evidenceNew} missing="Not in this version" />
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted">Departments</span>
                    {change.departments.map((d) => (
                      <DepartmentChip key={d} department={d} />
                    ))}
                  </div>

                  <div className="mt-4 flex gap-3 rounded-lg bg-[var(--brand-tint)] px-4 py-3">
                    <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-[var(--brand)]" />
                    <div className="text-sm">
                      <p className="font-medium">{change.suggestedAction}</p>
                      {change.rationale && <p className="mt-0.5 text-muted">{change.rationale}</p>}
                    </div>
                  </div>

                  {canDecide && change.status === "PENDING_REVIEW" && (
                    <div className="mt-6 border-t border-line pt-5">
                      <DecisionForm
                        changeId={change.id}
                        field={change.field}
                        commentOnApprove={requireCommentOnApprove}
                        commentOnReject={requireCommentOnReject}
                      />
                    </div>
                  )}

                  <details className="group mt-5 border-t border-line pt-4 text-sm">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-2 font-medium text-muted transition-colors duration-150 hover:text-ink">
                      <History aria-hidden className="size-4" />
                      Decision history ({change.decisions.length})
                    </summary>
                    {change.decisions.length === 0 ? (
                      <p className="mt-2 text-muted">No decisions yet.</p>
                    ) : (
                      <ol className="mt-3 space-y-2">
                        {change.decisions.map((d) => (
                          <li key={d.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <StatusBadge status={d.decision} />
                            <span>
                              by {d.reviewer.name}, {formatDate(d.createdAt)}
                            </span>
                            {d.comment && <q className="text-muted">{d.comment}</q>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </details>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
