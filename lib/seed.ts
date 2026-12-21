// Demo data (docs/SPEC.md section 4). Safe to run again and again:
// organisations, projects and users are upserted, and Beta V1 is only added if
// Maple Court has no versions yet. Alpha versions are NOT seeded: the demo uploads them live.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";
import { syncOrganizations } from "@/lib/org-sync";
import { upsertUser, type NewUser } from "@/lib/users";

export const DEMO_USERS: Omit<NewUser, "password">[] = [
  { orgSlug: "alpha", email: "alpha.designer@alpha.test", name: "Alpha Designer", role: "DESIGNER" },
  { orgSlug: "alpha", email: "alpha.reviewer@alpha.test", name: "Alpha Reviewer", role: "REVIEWER" },
  { orgSlug: "alpha", email: "alpha.marketing@alpha.test", name: "Alpha Marketing", role: "MARKETING" },
  { orgSlug: "alpha", email: "alpha.sales@alpha.test", name: "Alpha Sales", role: "SALES" },
  { orgSlug: "beta", email: "beta.reviewer@beta.test", name: "Beta Reviewer", role: "REVIEWER" },
  { orgSlug: "beta", email: "beta.designer@beta.test", name: "Beta Designer", role: "DESIGNER" },
];

const BETA_V1_FILE = path.join(process.cwd(), "sample-data", "beta_project_b_v1.txt");

async function seedBetaVersionOne() {
  const project = await prisma.project.findFirstOrThrow({
    where: { code: "B", org: { slug: "beta" } },
  });
  const existing = await prisma.documentVersion.count({ where: { projectId: project.id } });
  if (existing > 0) {
    return "skipped (Maple Court already has versions)";
  }

  const designer = await prisma.user.findUniqueOrThrow({ where: { email: "beta.designer@beta.test" } });
  const bytes = readFileSync(BETA_V1_FILE);
  const version = await prisma.documentVersion.create({
    data: {
      orgId: project.orgId,
      projectId: project.id,
      versionNumber: 1,
      fileName: path.basename(BETA_V1_FILE),
      mimeType: "text/plain",
      sizeBytes: bytes.length,
      originalContent: bytes,
      extractedText: bytes.toString("utf8"),
      contentHash: createHash("sha256").update(bytes).digest("hex"),
      uploadedById: designer.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      orgId: project.orgId,
      actorId: null,
      action: "seed.version",
      entityType: "DocumentVersion",
      entityId: version.id,
      meta: { versionNumber: 1, fileName: version.fileName },
    },
  });
  return "created Maple Court version 1";
}

export async function seedDemoData(password: string) {
  const orgs = await syncOrganizations();
  for (const user of DEMO_USERS) {
    await upsertUser({ ...user, password });
  }
  const betaVersion = await seedBetaVersionOne();
  return { orgs, users: DEMO_USERS.length, betaVersion };
}
