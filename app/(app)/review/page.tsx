// Review desk. The server loads the changes (filtered by the URL) plus the full text of the
// versions they come from; the client desk (review-desk.tsx) handles selection and decisions.
import { Lock } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { changeFiltersSchema, listChanges } from "@/lib/changes";
import { listComparisons } from "@/lib/comparisons";
import { getVersion } from "@/lib/documents";
import { formatDate, trustChecks } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";
import { FilterBar } from "./filter-bar";
import { ReviewDesk, type DeskChange } from "./review-desk";

type SearchParams = Promise<Record<string, string | undefined>>;

export default async function ReviewPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageUser();
  if (!can(user, "viewPendingChanges")) {
    return (
      <>
        <PageHeader eyebrow="Review desk" title="Review changes" description="Reviewers decide which detected changes are real." />
        <EmptyState icon={Lock}>Your role cannot review changes. See the Feed for approved changes.</EmptyState>
      </>
    );
  }

  const params = await searchParams;
  // Every filter comes straight from the URL. Empty values and "all" mean "no filter", and
  // the default view is pending changes. The schema ignores keys it does not know (like ?change=),
  // so a new filter needs no change here: only its <select> in filter-bar.tsx.
  const query = { ...params, status: params.status ?? "PENDING_REVIEW" };
  const raw = Object.fromEntries(Object.entries(query).filter(([, value]) => value && value !== "all"));
  const parsed = changeFiltersSchema.safeParse(raw);
  const filters = parsed.success ? parsed.data : {};

  const [changes, projects] = await Promise.all([listChanges(user, filters), listProjectsForUser(user)]);
  const { requireCommentOnApprove, requireCommentOnReject } = user.org.settings.approval;

  // The two versions behind each change, so the desk can show both documents in full.
  const projectIds = [...new Set(changes.map((c) => c.projectId))];
  const comparisons = (await Promise.all(projectIds.map((pid) => listComparisons(user, pid)))).flat();
  const comparisonById = new Map(comparisons.map((c) => [c.id, c]));
  const neededVersions = new Map<string, string>(); // versionId -> projectId
  for (const change of changes) {
    const c = comparisonById.get(change.comparisonId);
    if (c) neededVersions.set(c.fromVersionId, c.projectId).set(c.toVersionId, c.projectId);
  }
  const versions = await Promise.all([...neededVersions].map(([vid, pid]) => getVersion(user, pid, vid)));
  const texts: Record<string, string> = Object.fromEntries(versions.map((v) => [v.id, v.extractedText]));

  const deskChanges: DeskChange[] = changes.map((change) => {
    const c = comparisonById.get(change.comparisonId);
    const oldText = c ? texts[c.fromVersionId] : "";
    const newText = c ? texts[c.toVersionId] : "";
    return {
      id: change.id,
      field: change.field,
      projectName: change.project.name,
      oldValue: change.oldValue,
      newValue: change.newValue,
      status: change.status,
      evidenceOld: change.evidenceOld,
      evidenceNew: change.evidenceNew,
      evidenceVerified: change.evidenceVerified,
      impactBasis: change.impactBasis,
      ruleCheck: change.ruleCheck,
      departments: change.departments,
      suggestedAction: change.suggestedAction,
      rationale: change.rationale,
      fromNumber: c?.fromVersion.versionNumber ?? null,
      toNumber: c?.toVersion.versionNumber ?? null,
      fromVersionId: c?.fromVersionId ?? null,
      toVersionId: c?.toVersionId ?? null,
      checks: trustChecks(change, oldText, newText),
      decisions: change.decisions.map((d) => ({
        id: d.id,
        decision: d.decision,
        reviewer: d.reviewer.name,
        comment: d.comment,
        createdAt: formatDate(d.createdAt),
      })),
    };
  });

  const pendingCount = changes.filter((c) => c.status === "PENDING_REVIEW").length;
  const canDecide = can(user, "approveChange");

  return (
    <>
      <PageHeader
        eyebrow="Review desk"
        title="Review changes"
        description={
          canDecide
            ? "Check each change against both documents, then approve or reject it."
            : "Changes found by AI comparisons. Reviewers approve or reject them."
        }
      >
        {query.status === "PENDING_REVIEW" && (
          <p className="text-sm text-muted">
            <span className="font-display text-4xl text-ink tabular">{pendingCount}</span> waiting for a decision
          </p>
        )}
      </PageHeader>

      <ReviewDesk
        key={JSON.stringify(filters)}
        changes={deskChanges}
        texts={texts}
        initialId={params.change ?? null}
        canDecide={canDecide}
        commentOnApprove={requireCommentOnApprove}
        commentOnReject={requireCommentOnReject}
        filters={<FilterBar values={query} projects={projects} />}
      />
    </>
  );
}
