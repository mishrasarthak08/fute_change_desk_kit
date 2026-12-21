import { ArrowUpRight, Building2, FileText } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { listChanges } from "@/lib/changes";
import { listVersions } from "@/lib/documents";
import { formatDate } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function ProjectsPage() {
  const user = await requirePageUser();
  const projects = await listProjectsForUser(user);
  const showPending = can(user, "viewPendingChanges");

  // A few small queries per project; fine for the handful of projects an org has.
  const cards = await Promise.all(
    projects.map(async (project) => {
      const [versions, pending] = await Promise.all([
        listVersions(user, project.id),
        showPending ? listChanges(user, { projectId: project.id, status: "PENDING_REVIEW" }) : [],
      ]);
      return { project, latest: versions[0], pendingCount: pending.length };
    }),
  );

  return (
    <>
      <PageHeader title="Projects" description="Every project in your organisation, with its latest brief version." />
      {cards.length === 0 ? (
        <EmptyState icon={Building2}>No projects yet. Add one in config/organizations.json and run npm run org:sync.</EmptyState>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {cards.map(({ project, latest, pendingCount }) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="group block rounded-xl border border-line bg-surface p-6 shadow-card transition-[box-shadow,border-color] duration-200 hover:border-faint/60 hover:shadow-raised"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-medium">{project.name}</h2>
                    <p className="mt-1 text-sm text-muted">Project code {project.code}</p>
                  </div>
                  <ArrowUpRight aria-hidden className="size-5 text-faint transition-colors duration-150 group-hover:text-[var(--brand)]" />
                </div>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
                  <div>
                    <dt className="text-muted">Latest version</dt>
                    <dd className="tabular mt-0.5 flex items-center gap-1.5 font-medium">
                      <FileText aria-hidden className="size-3.5 text-faint" />
                      {latest ? `V${latest.versionNumber}` : "None yet"}
                    </dd>
                  </div>
                  {showPending && (
                    <div>
                      <dt className="text-muted">Pending changes</dt>
                      <dd className="tabular mt-0.5 font-medium">
                        {pendingCount > 0 ? <span className="text-amber-800">{pendingCount} to review</span> : "None"}
                      </dd>
                    </div>
                  )}
                  <div className={showPending ? "" : "col-span-2"}>
                    <dt className="text-muted">Last updated</dt>
                    <dd className="mt-0.5 font-medium">{latest ? formatDate(latest.createdAt) : "-"}</dd>
                  </div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
