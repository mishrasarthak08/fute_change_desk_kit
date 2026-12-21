// Copies config/organizations.json into the database. Safe to run any number of times:
// organisations are matched by slug and projects by (org, code), then created or updated.
// Nothing is ever deleted: removing a project from the JSON leaves its data in place.
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { orgFileSchema, settingsFromEntry, type OrgEntry } from "@/lib/org-config";

// Only scripts import this file, so the web app never reads the config from disk.
const CONFIG_PATH = path.join(process.cwd(), "config", "organizations.json");

/** Reads and validates the config file. Throws a readable error if anything is wrong. */
export function loadOrgFile(filePath = CONFIG_PATH): OrgEntry[] {
  const raw: unknown = JSON.parse(readFileSync(filePath, "utf8"));
  const result = orgFileSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid ${filePath}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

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
