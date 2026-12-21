// The seed must be safe to run twice and must produce exactly the demo data from SPEC section 4.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getOrgSettings } from "@/lib/org-config";
import { seedDemoData } from "@/lib/seed";
import { resetTestDatabase } from "./helpers/db";

const PASSWORD = "test-password-123";

beforeAll(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("seedDemoData", () => {
  it("creates 2 orgs, 2 projects, 6 users and Beta V1, and is idempotent", async () => {
    await seedDemoData(PASSWORD);
    const second = await seedDemoData(PASSWORD);

    expect(await prisma.organization.count()).toBe(2);
    expect(await prisma.project.count()).toBe(2);
    expect(await prisma.user.count()).toBe(6);
    expect(second.betaVersion).toMatch(/skipped/);

    const versions = await prisma.documentVersion.findMany({ include: { project: true } });
    expect(versions).toHaveLength(1);
    expect(versions[0].project.name).toBe("Maple Court");
    expect(versions[0].versionNumber).toBe(1);
  });

  it("puts each user in the right organisation and never stores the plain password", async () => {
    const betaReviewer = await prisma.user.findUniqueOrThrow({
      where: { email: "beta.reviewer@beta.test" },
      include: { org: true },
    });
    expect(betaReviewer.org.slug).toBe("beta");
    expect(betaReviewer.role).toBe("REVIEWER");
    expect(betaReviewer.passwordHash).not.toContain(PASSWORD);
    expect(betaReviewer.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("stores the org settings so the app can read them back", async () => {
    const beta = await prisma.organization.findUniqueOrThrow({ where: { slug: "beta" } });
    expect(getOrgSettings(beta).approval.requireCommentOnApprove).toBe(true);
    expect(getOrgSettings(beta).branding.primaryColor).toBe("#7A2E2E");
  });
});
