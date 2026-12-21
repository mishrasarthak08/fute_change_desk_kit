import { ArrowRight, Newspaper } from "lucide-react";
import { requirePageUser } from "@/lib/auth";
import { listFeed } from "@/lib/changes";
import { formatDate } from "@/lib/page-helpers";
import { Card, DepartmentChip, EmptyState, PageHeader } from "@/components/ui";

export default async function FeedPage() {
  const user = await requirePageUser();
  const changes = await listFeed(user);

  return (
    <>
      <PageHeader title="Approved changes" description="What has been confirmed across your projects, newest first." />
      {changes.length === 0 ? (
        <EmptyState icon={Newspaper}>Nothing approved yet. Approved changes appear here, newest first.</EmptyState>
      ) : (
        <ol className="relative max-w-3xl">
          {changes.map((change, i) => {
            const approval = change.decisions.find((d) => d.decision === "APPROVED");
            return (
              <li key={change.id} id={`change-${change.id}`} className="relative flex scroll-mt-8 gap-5 pb-8 last:pb-0">
                {i < changes.length - 1 && <span aria-hidden className="absolute top-4 bottom-0 left-[7px] w-px bg-line" />}
                <span aria-hidden className="relative mt-2 size-[15px] shrink-0 rounded-full border-[3px] border-canvas bg-[var(--brand)] ring-1 ring-line" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">
                    {change.decidedAt ? formatDate(change.decidedAt) : "Date unknown"} · approved by {approval?.reviewer.name ?? "unknown"}
                  </p>
                  <Card className="mt-2 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-display text-xl font-medium">{change.field}</h2>
                      <span className="text-sm text-muted">{change.project.name}</span>
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-muted line-through decoration-faint">{change.oldValue}</span>
                      <ArrowRight aria-label="changed to" className="size-4 text-faint" />
                      <strong className="font-semibold">{change.newValue}</strong>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {change.departments.map((d) => (
                        <DepartmentChip key={d} department={d} />
                      ))}
                    </div>
                    {approval?.comment && <p className="mt-3 border-t border-line pt-3 text-sm text-muted">&ldquo;{approval.comment}&rdquo;</p>}
                  </Card>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
