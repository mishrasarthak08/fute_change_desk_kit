import Link from "next/link";
import { FacadeIllustration } from "@/components/facade-illustration";
import { EmptyState, Eyebrow, Mono, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { listChanges } from "@/lib/changes";
import { listComparisons } from "@/lib/comparisons";
import { listVersions } from "@/lib/documents";
import { relativeTime } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";

export default async function ProjectsPage() {
  const user = await requirePageUser();
  const projects = await listProjectsForUser(user);
  const showPending = can(user, "viewPendingChanges");

  // A few small queries per project; fine for the handful of projects an org has.
  const plates = await Promise.all(
    projects.map(async (project) => {
      const [versions, pending, comparisons] = await Promise.all([
        listVersions(user, project.id),
        showPending ? listChanges(user, { projectId: project.id, status: "PENDING_REVIEW" }) : [],
        showPending ? listComparisons(user, project.id) : [],
      ]);
      const dates = [versions[0]?.createdAt, comparisons[0]?.createdAt].filter((d): d is Date => Boolean(d));
      const lastActivity = dates.sort((a, b) => b.getTime() - a.getTime())[0];
      return { project, latest: versions[0], pendingCount: pending.length, lastActivity };
    }),
  );

  return (
    <>
      <PageHeader eyebrow={`Portfolio · ${user.org.name}`} title="Projects" description="Every development in your organisation, with its latest brief version." />
      {plates.length === 0 ? (
        <EmptyState>No projects yet. Add one in config/organizations.json and run npm run org:sync.</EmptyState>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
          {plates.map(({ project, latest, pendingCount, lastActivity }) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="group block overflow-hidden rounded-xl border border-line bg-paper transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-faint/70 hover:shadow-float"
              >
                <div className="blueprint border-b border-line px-6 pt-6">
                  <FacadeIllustration code={project.code} className="mx-auto h-40 w-full max-w-sm" />
                </div>
                <div className="p-6">
                  <Eyebrow>Project {project.code}</Eyebrow>
                  <h2 className="mt-2 font-display text-[32px] leading-tight font-normal tracking-[-0.01em]">{project.name}</h2>
                  <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
                    <div>
                      <dt className="text-muted">Latest version</dt>
                      <dd className="mt-1 font-medium">{latest ? <Mono>V{latest.versionNumber}</Mono> : "None yet"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Pending</dt>
                      <dd className="mt-1 font-medium">
                        {!showPending ? (
                          <span className="text-muted">-</span>
                        ) : pendingCount > 0 ? (
                          <span className="text-amber-800">
                            <Mono>{pendingCount}</Mono> to review
                          </span>
                        ) : (
                          "None"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Last activity</dt>
                      <dd className="mt-1 font-medium">{lastActivity ? <Mono>{relativeTime(lastActivity)}</Mono> : "-"}</dd>
                    </div>
                  </dl>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
