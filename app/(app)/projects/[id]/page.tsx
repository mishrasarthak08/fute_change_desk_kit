// Project page, three zones: specification sheet (approved facts) | version timeline | comparisons.
import { ArrowRight, RotateCcw, Scissors } from "lucide-react";
import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, Mono, PageHeader, SectionLabel } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { listChanges } from "@/lib/changes";
import { listComparisons } from "@/lib/comparisons";
import { getVersion, listCurrentFacts, listVersions } from "@/lib/documents";
import { formatDate, formatShortDate, orNotFound } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";
import { CompareButton } from "./compare-button";
import { UploadForm } from "./upload-form";
import { VersionTimeline } from "./version-timeline";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const project = await orNotFound(findProjectForUser(user, id));
  const [facts, versions, approved] = await Promise.all([
    listCurrentFacts(user, id),
    listVersions(user, id),
    listChanges(user, { projectId: id, status: "APPROVED" }),
  ]);
  // Brief texts are short, so the drawer gets them up front instead of fetching on click.
  const withText = await Promise.all(versions.map((v) => getVersion(user, id, v.id)));
  const canCompare = can(user, "runComparison");
  const comparisons = canCompare ? await listComparisons(user, id) : [];
  // The value each fact had before the approved change that set it ("was: limestone").
  const previousValue = new Map(approved.map((c) => [c.id, c.oldValue]));

  return (
    <>
      <PageHeader
        eyebrow={`Project ${project.code}`}
        title={project.name}
        description={
          <>
            <Mono>{versions.length}</Mono> {versions.length === 1 ? "version" : "versions"} uploaded
            {versions[0] && (
              <>
                {" "}· latest <Mono>V{versions[0].versionNumber}</Mono> on <Mono>{formatShortDate(versions[0].createdAt)}</Mono>
              </>
            )}
          </>
        }
      />

      <div className="grid items-start gap-10 xl:grid-cols-[16rem_minmax(0,1fr)_18rem] xl:gap-8 2xl:grid-cols-[18rem_minmax(0,1fr)_20rem] 2xl:gap-12">
        {/* Zone 1: specification sheet */}
        <section aria-labelledby="spec-title" className="xl:sticky xl:top-10">
          <SectionLabel>
            <span id="spec-title">Specification sheet</span>
          </SectionLabel>
          {facts.length === 0 ? (
            <p className="text-sm text-muted">No approved changes yet. Approved values appear here as the project&apos;s current facts.</p>
          ) : (
            <dl className="space-y-4">
              {facts.map((fact) => {
                const was = previousValue.get(fact.sourceChangeId);
                return (
                  <div key={fact.id}>
                    <div className="flex items-baseline gap-2">
                      <dt className="min-w-0 text-sm">{fact.field}</dt>
                      <span aria-hidden className="mb-1 h-px min-w-4 flex-1 border-b border-dotted border-faint" />
                      <dd className="shrink-0 font-mono text-sm font-medium whitespace-nowrap tabular">{fact.value}</dd>
                    </div>
                    <p className="mt-0.5 text-right text-xs text-muted">
                      {was && (
                        <>
                          was: <span className="font-mono line-through decoration-faint">{was}</span> ·{" "}
                        </>
                      )}
                      <span className="font-mono">{formatShortDate(fact.updatedAt)}</span>
                    </p>
                  </div>
                );
              })}
            </dl>
          )}
        </section>

        {/* Zone 2: versions */}
        <section aria-labelledby="versions-title" className="min-w-0">
          <SectionLabel>
            <span id="versions-title">Versions</span>
          </SectionLabel>
          {can(user, "uploadVersion") && (
            <div className="mb-6">
              <UploadForm projectId={project.id} />
            </div>
          )}
          {versions.length === 0 ? (
            <EmptyState>No versions uploaded yet.</EmptyState>
          ) : (
            <VersionTimeline
              projectId={project.id}
              versions={withText.map((v) => ({
                id: v.id,
                versionNumber: v.versionNumber,
                fileName: v.fileName,
                uploadedBy: v.uploadedBy.name,
                createdAt: formatDate(v.createdAt),
                text: v.extractedText,
              }))}
            />
          )}
        </section>

        {/* Zone 3: comparisons (designers and reviewers) */}
        {canCompare && (
          <section aria-labelledby="comparisons-title" className="min-w-0">
            <SectionLabel>
              <span id="comparisons-title">AI comparisons</span>
            </SectionLabel>
            <CompareButton projectId={project.id} from={versions[1]?.versionNumber} to={versions[0]?.versionNumber} />
            {comparisons.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No comparisons yet. Upload two versions, then compare.</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {comparisons.map((c) => (
                  <li key={c.id} className="rounded-xl border border-line bg-paper p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Mono className="font-medium">
                        V{c.fromVersion.versionNumber} → V{c.toVersion.versionNumber}
                      </Mono>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted">{formatDate(c.createdAt)}</p>
                    {c.status === "SUCCEEDED" && (
                      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted">
                          <Mono>{c._count.changeItems}</Mono> {c._count.changeItems === 1 ? "change" : "changes"} found
                        </span>
                        <Link href={`/review?projectId=${project.id}&status=all`} className="inline-flex items-center gap-1 font-medium text-[var(--brand)] hover:underline">
                          Review desk <ArrowRight aria-hidden className="size-4" />
                        </Link>
                      </div>
                    )}
                    {c.status === "FAILED" && (
                      <div className="mt-3 space-y-3 rounded-lg border border-red-200 bg-red-50/70 p-3">
                        <p className="text-sm text-red-900">{c.lastError}</p>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-red-800">Attempt {c.attemptCount}</span>
                          <ActionButton
                            url={`/api/comparisons/${c.id}/retry`}
                            label="Retry"
                            busyLabel="Retrying..."
                            success="Retry finished."
                            variant="secondary"
                            icon={<RotateCcw aria-hidden className="size-4" />}
                          />
                        </div>
                      </div>
                    )}
                    {c.truncated && (
                      <p className="mt-3 flex items-center gap-2 text-xs text-amber-800">
                        <Scissors aria-hidden className="size-3.5" /> A document was shortened before it was sent to the AI.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
