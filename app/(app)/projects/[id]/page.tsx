import { ArrowRight, ClipboardList, FileStack, GitCompareArrows, RotateCcw, Scissors } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { ActionButton } from "@/components/action-button";
import { StatusBadge } from "@/components/status-badge";
import { Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";
import { listComparisons } from "@/lib/comparisons";
import { getVersion, listCurrentFacts, listVersions } from "@/lib/documents";
import { formatDate, orNotFound } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";
import { UploadForm } from "./upload-form";
import { VersionTimeline } from "./version-timeline";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const project = await orNotFound(findProjectForUser(user, id));
  const [facts, versions] = await Promise.all([listCurrentFacts(user, id), listVersions(user, id)]);
  // Brief texts are short, so the drawer gets them up front instead of fetching on click.
  const withText = await Promise.all(versions.map((v) => getVersion(user, id, v.id)));
  const canCompare = can(user, "runComparison");
  const comparisons = canCompare ? await listComparisons(user, id) : [];

  return (
    <>
      <PageHeader
        title={project.name}
        description={`Project code ${project.code} · ${versions.length} ${versions.length === 1 ? "version" : "versions"} uploaded`}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-8">
          {canCompare && (
            <section>
              <SectionTitle
                aside={
                  <ActionButton
                    url={`/api/projects/${project.id}/comparisons`}
                    label="Compare latest two versions"
                    busyLabel="Comparing..."
                    success="Comparison finished. The changes are ready to review."
                    icon={<GitCompareArrows aria-hidden className="size-4" />}
                  />
                }
              >
                AI comparisons
              </SectionTitle>
              {comparisons.length === 0 ? (
                <EmptyState icon={GitCompareArrows}>No comparisons yet. Upload two versions, then compare.</EmptyState>
              ) : (
                <ul className="space-y-3">
                  {comparisons.map((c) => (
                    <li key={c.id}>
                      <Card className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <p className="tabular font-medium">
                              V{c.fromVersion.versionNumber} <ArrowRight aria-label="to" className="inline size-4 text-faint" /> V{c.toVersion.versionNumber}
                            </p>
                            <StatusBadge status={c.status} />
                          </div>
                          <p className="text-sm text-muted">{formatDate(c.createdAt)}</p>
                        </div>
                        {c.status === "SUCCEEDED" && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                            <p className="text-muted">
                              {c._count.changeItems} {c._count.changeItems === 1 ? "change" : "changes"} found
                            </p>
                            <Link href={`/review?projectId=${project.id}`} className="inline-flex items-center gap-1 font-medium text-[var(--brand)] hover:underline">
                              Review changes <ArrowRight aria-hidden className="size-4" />
                            </Link>
                          </div>
                        )}
                        {c.status === "FAILED" && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3">
                            <p className="text-sm text-red-800">
                              {c.lastError} <span className="text-red-700/80">(attempt {c.attemptCount})</span>
                            </p>
                            <ActionButton
                              url={`/api/comparisons/${c.id}/retry`}
                              label="Retry"
                              busyLabel="Retrying..."
                              success="Retry finished."
                              variant="secondary"
                              icon={<RotateCcw aria-hidden className="size-4" />}
                            />
                          </div>
                        )}
                        {c.truncated && (
                          <p className="mt-3 flex items-center gap-2 text-sm text-amber-800">
                            <Scissors aria-hidden className="size-4" /> A document was shortened before it was sent to the AI.
                          </p>
                        )}
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section>
            <SectionTitle>Versions</SectionTitle>
            <Card className="space-y-6 p-6">
              {can(user, "uploadVersion") && <UploadForm projectId={project.id} />}
              {versions.length === 0 ? (
                <EmptyState icon={FileStack}>No versions uploaded yet.</EmptyState>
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
            </Card>
          </section>
        </div>

        <aside className="order-first lg:sticky lg:top-12 lg:order-none">
          <Card className="overflow-hidden">
            <div className="border-b border-line bg-[var(--brand-tint)] px-6 py-4">
              <h2 className="font-display text-xl font-medium">Current approved facts</h2>
              <p className="mt-0.5 text-sm text-muted">Only approved changes appear here.</p>
            </div>
            {facts.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted">
                <ClipboardList aria-hidden className="size-6 text-faint" strokeWidth={1.5} />
                No approved changes yet.
              </div>
            ) : (
              <dl className="divide-y divide-line">
                {facts.map((fact) => (
                  <div key={fact.id} className="px-6 py-4">
                    <dt className="text-xs font-medium tracking-wide text-muted uppercase">{fact.field}</dt>
                    <dd className="tabular mt-1 font-display text-lg">{fact.value}</dd>
                    <dd className="mt-0.5 text-xs text-muted">Updated {formatDate(fact.updatedAt)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
