// Copies config/organizations.json into the database. Safe to run any number of times:
// organisations are matched by slug and projects by (org, code), then created or updated.
// Nothing is ever deleted: removing a project from the JSON leaves its data in place.
import { prisma } from "@/lib/db";
import { loadOrgFile, settingsFromEntry, type OrgEntry } from "@/lib/org-config";

export async function syncOrganizations(entries: OrgEntry[] = loadOrgFile()) {
  const summary: { slug: string; projects: string[] }[] = [];

  for (const entry of entries) {
    const config = settingsFromEntry(entry);
    const org = await prisma.organization.upsert({
      where: { slug: entry.slug },
      create: { slug: entry.slug, name: entry.name, config },
      update: { name: entry.name, config },
    });

    for (const project of entry.projects) {
      await prisma.project.upsert({
        where: { orgId_code: { orgId: org.id, code: project.code } },
        create: { orgId: org.id, code: project.code, name: project.name },
        update: { name: project.name },
      });
    }

    summary.push({ slug: entry.slug, projects: entry.projects.map((p) => p.code) });
  }

  return summary;
}
