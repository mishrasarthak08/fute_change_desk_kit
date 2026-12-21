// Access control: no session -> 401, other organisation -> 404, wrong role -> 403.
// These call the same functions the API routes use.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { userFromToken, type SessionUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { assertCan, can } from "@/lib/permissions";
import { seedDemoData } from "@/lib/seed";
import { signSession } from "@/lib/session";
import { decide } from "@/lib/review";
import { findProjectForUser } from "@/lib/tenant";
import { resetTestDatabase } from "./helpers/db";

async function login(email: string): Promise<SessionUser> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return userFromToken(await signSession(user.id));
}

async function statusOf(promise: Promise<unknown> | (() => unknown)) {
  try {
    await (typeof promise === "function" ? promise() : promise);
    return 200;
  } catch (error) {
    if (error instanceof HttpError) return error.status;
    throw error;
  }
}

let alphaProjectId: string;
let alphaChangeId: string;

beforeAll(async () => {
  await resetTestDatabase();
  await seedDemoData("test-password-123");
  const project = await prisma.project.findFirstOrThrow({ where: { code: "A" } });
  alphaProjectId = project.id;

  // One pending Alpha change to try to decide on.
  const designer = await prisma.user.findUniqueOrThrow({ where: { email: "alpha.designer@alpha.test" } });
  const version = (n: number) =>
    prisma.documentVersion.create({
      data: {
        orgId: project.orgId, projectId: project.id, versionNumber: n, fileName: `v${n}.txt`,
        mimeType: "text/plain", sizeBytes: 1, originalContent: new Uint8Array([1]),
        extractedText: "x", contentHash: `h${n}`, uploadedById: designer.id,
      },
    });
  const [v1, v2] = [await version(1), await version(2)];
  const comparison = await prisma.comparison.create({
    data: {
      orgId: project.orgId, projectId: project.id, fromVersionId: v1.id, toVersionId: v2.id,
      status: "SUCCEEDED", createdById: designer.id,
    },
  });
  const change = await prisma.changeItem.create({
    data: {
      orgId: project.orgId, projectId: project.id, comparisonId: comparison.id,
      field: "Entrance facade", oldValue: "limestone", newValue: "terracotta",
      evidenceOld: "Entrance facade: limestone", evidenceNew: "Entrance facade: terracotta",
      departments: ["DESIGN", "MARKETING"], suggestedAction: "Update.", impactBasis: "INFERRED",
      evidenceVerified: true, ruleCheck: "CONFIRMED",
    },
  });
  alphaChangeId = change.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("authentication", () => {
  it("no session -> 401", async () => {
    expect(await statusOf(userFromToken(undefined))).toBe(401);
  });

  it("forged session token -> 401", async () => {
    expect(await statusOf(userFromToken("not-a-real-token"))).toBe(401);
  });
});

describe("organisation isolation", () => {
  it("Beta Reviewer requesting the Alpha project -> 404", async () => {
    const betaReviewer = await login("beta.reviewer@beta.test");
    expect(await statusOf(findProjectForUser(betaReviewer, alphaProjectId))).toBe(404);
  });

  it("Alpha Reviewer can open the Alpha project", async () => {
    const alphaReviewer = await login("alpha.reviewer@alpha.test");
    expect(await statusOf(findProjectForUser(alphaReviewer, alphaProjectId))).toBe(200);
  });
});

describe("decisions", () => {
  it("Beta Reviewer deciding an Alpha change -> 404, and the change stays pending", async () => {
    const betaReviewer = await login("beta.reviewer@beta.test");
    const status = await statusOf(decide(betaReviewer, alphaChangeId, { decision: "APPROVED", comment: "ok" }));
    expect(status).toBe(404);
    const change = await prisma.changeItem.findUniqueOrThrow({ where: { id: alphaChangeId } });
    expect(change.status).toBe("PENDING_REVIEW");
  });

  it("Alpha Marketing approving -> 403", async () => {
    const marketing = await login("alpha.marketing@alpha.test");
    expect(await statusOf(decide(marketing, alphaChangeId, { decision: "APPROVED", comment: "" }))).toBe(403);
  });

  it("Alpha Designer approving -> 403", async () => {
    const designer = await login("alpha.designer@alpha.test");
    expect(await statusOf(decide(designer, alphaChangeId, { decision: "APPROVED", comment: "" }))).toBe(403);
  });

  it("permission matrix: only reviewers approve, only designers upload", async () => {
    const marketing = await login("alpha.marketing@alpha.test");
    const reviewer = await login("alpha.reviewer@alpha.test");
    expect(can(reviewer, "approveChange")).toBe(true);
    expect(can(reviewer, "uploadVersion")).toBe(false);
    expect(await statusOf(() => assertCan(marketing, "uploadVersion"))).toBe(403);
  });
});
