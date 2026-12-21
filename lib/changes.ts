// Reading change items, the approved feed and alerts. All queries are scoped to the user's org.
import { z } from "zod";
import type { SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { notFound } from "@/lib/http";
import { assertCan, can, departmentsForRole } from "@/lib/permissions";

// Filters for GET /api/changes and the /review page.
// To add a filter: add it to changeFiltersSchema and add one line to changesWhere below.
export const changeFiltersSchema = z.object({
  status: z.enum(["PENDING_REVIEW", "APPROVED", "REJECTED"]).optional(),
  projectId: z.string().min(1).optional(),
  department: z.enum(["DESIGN", "MARKETING", "SALES"]).optional(),
});
export type ChangeFilters = z.infer<typeof changeFiltersSchema>;

/** Turns the filters into a Prisma "where". Always scoped to the user's organisation. */
function changesWhere(orgId: string, filters: ChangeFilters): Prisma.ChangeItemWhereInput {
  return {
    orgId,
    ...(filters.status && { status: filters.status }),
    ...(filters.projectId && { projectId: filters.projectId }),
    ...(filters.department && { departments: { has: filters.department } }),
  };
}

const changeInclude = {
  project: { select: { id: true, name: true } },
  decisions: {
    orderBy: { createdAt: "asc" },
    include: { reviewer: { select: { name: true } } },
  },
} as const satisfies Prisma.ChangeItemInclude;

export async function listChanges(user: SessionUser, rawFilters: unknown) {
  const filters = changeFiltersSchema.parse(rawFilters);
  // Marketing and Sales may only see approved changes.
  if (!can(user, "viewPendingChanges")) filters.status = "APPROVED";

  return prisma.changeItem.findMany({
    where: changesWhere(user.orgId, filters),
    orderBy: { createdAt: "desc" },
    include: changeInclude,
  });
}

export async function getChangeHistory(user: SessionUser, changeId: string) {
  const change = await prisma.changeItem.findFirst({ where: { id: changeId, orgId: user.orgId } });
  // Marketing/Sales cannot see non-approved changes, so for them those do not exist.
  if (!change || (!can(user, "viewPendingChanges") && change.status !== "APPROVED")) throw notFound("Change");
  return prisma.reviewDecision.findMany({
    where: { changeItemId: change.id, orgId: user.orgId },
    orderBy: { createdAt: "asc" },
    include: { reviewer: { select: { name: true } } },
  });
}

/** Approved changes, newest decision first. */
export async function listFeed(user: SessionUser) {
  assertCan(user, "viewFeed");
  return prisma.changeItem.findMany({
    where: { orgId: user.orgId, status: "APPROVED" },
    orderBy: { decidedAt: "desc" },
    include: changeInclude,
  });
}

/** Alerts for the user's department (reviewers see all departments). */
export async function listAlerts(user: SessionUser) {
  assertCan(user, "viewAlerts");
  return prisma.alert.findMany({
    where: { orgId: user.orgId, department: { in: departmentsForRole(user.role) } },
    orderBy: { createdAt: "desc" },
    include: { project: { select: { id: true, name: true } } },
  });
}

export async function countAlerts(user: SessionUser) {
  return prisma.alert.count({ where: { orgId: user.orgId, department: { in: departmentsForRole(user.role) } } });
}
