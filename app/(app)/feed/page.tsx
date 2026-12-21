// Feed: approved changes as an editorial timeline, grouped by the day they were approved.
// Alerts link here with #change-<id>; that entry is tinted (.target-highlight in globals.css).
import { requirePageUser } from "@/lib/auth";
import { listFeed } from "@/lib/changes";
import { formatTime, groupByDay } from "@/lib/page-helpers";
import { DepartmentChip, EmptyState, Eyebrow, PageHeader } from "@/components/ui";

export default async function FeedPage() {
  const user = await requirePageUser();
  const changes = await listFeed(user);
  const days = groupByDay(changes, (c) => c.decidedAt ?? c.createdAt);

  return (
    <>
      <PageHeader eyebrow={`Feed · ${user.org.name}`} title="Approved changes" description="Every change a reviewer has confirmed, newest first." />
      {changes.length === 0 ? (
        <EmptyState>Nothing approved yet. Approved changes appear here, newest first.</EmptyState>
      ) : (
        <div className="max-w-4xl space-y-14">
          {days.map(([day, items]) => {
            const date = items[0].decidedAt ?? items[0].createdAt;
            return (
              <section key={day} aria-label={day} className="grid gap-x-10 gap-y-4 md:grid-cols-[9rem_minmax(0,1fr)]">
                <header className="md:sticky md:top-8 md:self-start md:pt-4">
                  <p aria-hidden className="font-display text-6xl leading-none tabular">{date.getUTCDate()}</p>
                  <Eyebrow className="mt-2">
                    {date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}
                    <br />
                    {date.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}
                  </Eyebrow>
                </header>
                <ol>
                  {items.map((change) => {
                    const approval = change.decisions.findLast((d) => d.decision === "APPROVED");
                    return (
                      <li key={change.id} id={`change-${change.id}`} className="target-highlight border-t border-line px-4 py-7 first:border-t-0 first:pt-5 md:-mx-4">
                        <article>
                          <Eyebrow>
                            {change.decidedAt ? formatTime(change.decidedAt) : "Time unknown"} · {change.project.name}
                          </Eyebrow>
                          <h2 className="mt-2 font-display text-2xl leading-tight text-balance sm:text-3xl">
                            {change.project.name}: {change.field} is now {change.newValue}
                          </h2>
                          <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-2">
                            <div>
                              <dt className="text-xs text-muted">Was</dt>
                              <dd className="font-mono text-sm text-muted line-through decoration-faint">{change.oldValue}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted">Now</dt>
                              <dd className="font-mono text-sm font-medium">{change.newValue}</dd>
                            </div>
                          </dl>
                          {approval?.comment ? (
                            <blockquote className="mt-5 border-l-2 border-[var(--brand)] pl-4">
                              <p className="font-display text-xl leading-snug">&ldquo;{approval.comment}&rdquo;</p>
                              <footer className="mt-1.5 text-sm text-muted">Approved by {approval.reviewer.name}</footer>
                            </blockquote>
                          ) : (
                            <p className="mt-4 text-sm text-muted">Approved by {approval?.reviewer.name ?? "unknown"}</p>
                          )}
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {change.departments.map((d) => (
                              <DepartmentChip key={d} department={d} />
                            ))}
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
