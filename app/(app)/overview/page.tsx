// Home page: the org's change pipeline and what needs this user's attention.
// Uses only the existing, org-scoped service functions; each stage is shown only if the role
// may see that data.
import { ArrowRight, CircleAlert } from "lucide-react";
import Link from "next/link";
import { Pipeline, type Stage } from "@/components/pipeline";
import { DepartmentChip, EmptyState, Mono, PageHeader, SectionLabel } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { listAlerts, listChanges, listFeed } from "@/lib/changes";
import { listComparisons } from "@/lib/comparisons";
import { listVersions } from "@/lib/documents";
import { relativeTime } from "@/lib/page-helpers";
import { can, departmentsForRole } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";

type Attention = { key: string; href: string; title: string; detail: string; meta: string; warn?: boolean; departments?: string[] };

const ROLE_SENTENCE: Record<string, string> = {
  DESIGNER: "You upload new brief versions and run the AI comparison.",
  REVIEWER: "You decide which detected changes are real.",
  MARKETING: "You hear about approved changes that affect marketing.",
  SALES: "You hear about approved changes that affect sales.",
};

export default async function OverviewPage() {
  const user = await requirePageUser();
  const seesPipeline = can(user, "viewPendingChanges");

  const projects = await listProjectsForUser(user);
  const perProject = await Promise.all(
    projects.map(async (project) => ({
      project,
      versions: await listVersions(user, project.id),
      comparisons: seesPipeline ? await listComparisons(user, project.id) : [],
    })),
  );
  const [pending, approved, alerts] = await Promise.all([
    seesPipeline ? listChanges(user, { status: "PENDING_REVIEW" }) : [],
    listFeed(user),
    listAlerts(user),
  ]);

  const versionCount = perProject.reduce((n, p) => n + p.versions.length, 0);
  const comparedCount = perProject.reduce((n, p) => n + p.comparisons.filter((c) => c.status === "SUCCEEDED").length, 0);
  const departments = departmentsForRole(user.role).map((d) => d.charAt(0) + d.slice(1).toLowerCase());

  const stages: Stage[] = [
    { label: "Uploaded versions", value: versionCount, note: `across ${projects.length} ${projects.length === 1 ? "project" : "projects"}` },
    ...(seesPipeline
      ? [
          { label: "Compared", value: comparedCount, note: "successful AI comparisons" },
          { label: "Pending review", value: pending.length, note: "changes waiting for a decision" },
        ]
      : []),
    { label: "Approved", value: approved.length, note: "changes now in the facts" },
    { label: "Alerts sent", value: alerts.length, note: `to ${departments.join(", ")}` },
  ];

  // "Needs your attention", by role.
  let attention: Attention[] = [];
  let attentionTitle = "Newest alerts";
  if (user.role === "DESIGNER") {
    attentionTitle = "Versions not compared yet";
    attention = perProject.flatMap(({ project, versions, comparisons }) => {
      const [latest, previous] = versions;
      if (!latest || !previous) return [];
      const done = comparisons.some((c) => c.status === "SUCCEEDED" && c.toVersion.versionNumber === latest.versionNumber);
      if (done) return [];
      const failed = comparisons.find((c) => c.status === "FAILED" && c.toVersion.versionNumber === latest.versionNumber);
      return [
        {
          key: project.id,
          href: `/projects/${project.id}`,
          title: project.name,
          detail: failed ? `Comparison of V${previous.versionNumber} and V${latest.versionNumber} failed: retry it` : `V${latest.versionNumber} uploaded, compare it with V${previous.versionNumber}`,
          meta: relativeTime(latest.createdAt),
          warn: Boolean(failed),
        },
      ];
    });
  } else if (user.role === "REVIEWER") {
    attentionTitle = "Changes waiting for you";
    attention = pending.slice(0, 6).map((c) => ({
      key: c.id,
      href: `/review?change=${c.id}`,
      title: `${c.project.name}: ${c.field}`,
      detail: `${c.oldValue} → ${c.newValue}`,
      meta: relativeTime(c.createdAt),
      warn: !c.evidenceVerified,
    }));
  } else {
    attention = alerts.slice(0, 6).map((a) => ({
      key: a.id,
      href: `/feed#change-${a.changeItemId}`,
      title: a.project.name,
      detail: a.message,
      meta: relativeTime(a.createdAt),
      departments: [a.department],
    }));
  }

  return (
    <>
      <PageHeader
        eyebrow={`Overview · ${user.org.name}`}
        title={`Welcome back, ${user.name}.`}
        description={
          <>
            Signed in as <strong className="font-medium text-ink">{user.role.toLowerCase()}</strong>. {ROLE_SENTENCE[user.role]}
          </>
        }
      />

      <section aria-labelledby="pipeline-title" className="mb-14">
        <SectionLabel>
          <span id="pipeline-title">Change pipeline</span>
        </SectionLabel>
        <Pipeline stages={stages} />
      </section>

      <section aria-labelledby="attention-title">
        <SectionLabel>
          <span id="attention-title">Needs your attention · {attentionTitle}</span>
        </SectionLabel>
        {attention.length === 0 ? (
          <EmptyState>Nothing needs you right now. New work will appear here.</EmptyState>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {attention.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="group flex items-center gap-4 py-4 transition-colors duration-200 hover:bg-paper/70 sm:px-2">
                  {item.warn ? (
                    <CircleAlert aria-label="Needs a check" className="size-4 shrink-0 text-amber-700" />
                  ) : (
                    <span aria-hidden className="size-2 shrink-0 rounded-full bg-[var(--brand)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.title}</p>
                    <p className="truncate text-sm text-muted">{item.detail}</p>
                  </div>
                  {item.departments?.map((d) => <DepartmentChip key={d} department={d} />)}
                  <Mono className="hidden shrink-0 text-muted sm:inline">{item.meta}</Mono>
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--brand)]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
