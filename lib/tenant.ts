// Organisation-scoped lookups. Every query on tenant data goes through a helper that adds
// `orgId: user.orgId` (from the session, never from the request). A row from another
// organisation is simply "not found": 404, so we never reveal that it exists.
import { prisma } from "@/lib/db";
import { notFound } from "@/lib/http";

type OrgUser = { orgId: string };

export async function listProjectsForUser(user: OrgUser) {
  return prisma.project.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } });
}

export async function findProjectForUser(user: OrgUser, projectId: string) {
  const project = await prisma.project.findFirst({ where: { id: projectId, orgId: user.orgId } });
  if (!project) throw notFound("Project");
  return project;
}
