// Workflow: upload -> AI comparison (with failure and retry) -> review.
// Uses the same service functions as the API routes, with fake detectors instead of OpenAI.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ruleBasedDetector, ruleDiff } from "@/lib/ai/rule-parser";
import { AiError, type ChangeDetector } from "@/lib/ai/schema";
import { verifyChanges } from "@/lib/ai/verify";
import { userFromToken, type SessionUser } from "@/lib/auth";
import { retryComparison, startComparison } from "@/lib/comparisons";
import { prisma } from "@/lib/db";
import { createVersion } from "@/lib/documents";
import { HttpError } from "@/lib/http";
import { seedDemoData } from "@/lib/seed";
import { signSession } from "@/lib/session";
import { decide } from "@/lib/review";
import { resetTestDatabase } from "./helpers/db";

const V1 = readFileSync("sample-data/alpha_project_a_v1.txt", "utf8");
const V2 = readFileSync("sample-data/alpha_project_a_v2.txt", "utf8");

async function login(email: string): Promise<SessionUser> {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return userFromToken(await signSession(user.id));
}

function file(path: string) {
  return { name: path.split("/").pop()!, type: "", bytes: readFileSync(path) };
}

async function statusOf(promise: Promise<unknown>) {
  try {
    await promise;
    return 200;
  } catch (error) {
    if (error instanceof HttpError) return error.status;
    throw error;
  }
}

let designer: SessionUser;
let projectId: string;

beforeAll(async () => {
  await resetTestDatabase();
  await seedDemoData("test-password-123");
  designer = await login("alpha.designer@alpha.test");
  projectId = (await prisma.project.findFirstOrThrow({ where: { code: "A" } })).id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("AI parsing and verification", () => {
  it("rule parser finds exactly the 3 Alpha changes and not the apartment mix", () => {
    const changes = ruleDiff(V1, V2);
    expect(changes.map((c) => [c.field, c.oldValue, c.newValue])).toEqual([
      ["Entrance facade", "limestone", "terracotta"],
      ["Clubhouse area", "1,200 sqm", "1,350 sqm"],
      ["Sales gallery opening", "15 March 2027", "22 March 2027"],
    ]);
    expect(changes.some((c) => c.field === "Apartment mix")).toBe(false);
  });

  it("verifier flags an AI change with invented evidence as unverified and UNCERTAIN", () => {
    const [verified] = verifyChanges(
      [
        {
          field: "Swimming pool",
          oldValue: "25 m",
          newValue: "50 m",
          evidenceOld: "Swimming pool: 25 m",
          evidenceNew: "Swimming pool: 50 m",
          affectedDepartments: ["DESIGN"],
          impactBasis: "STATED",
          suggestedAction: "Update the pool.",
          rationale: "Made up.",
        },
      ],
      V1,
      V2,
    );
    expect(verified.evidenceVerified).toBe(false);
    expect(verified.impactBasis).toBe("UNCERTAIN");
    expect(verified.ruleCheck).toBe("NOT_CONFIRMED");
  });

  it("verifier accepts real evidence and confirms it with the rule check", () => {
    const verified = verifyChanges(ruleDiff(V1, V2), V1, V2);
    expect(verified.every((c) => c.evidenceVerified && c.ruleCheck === "CONFIRMED")).toBe(true);
  });

  it("adds the config table's departments to the AI's list", () => {
    const fromAi = ruleDiff(V1, V2).map((c, i) => ({ ...c, affectedDepartments: i === 2 ? ["SALES" as const] : [] }));
    const verified = verifyChanges(fromAi, V1, V2);
    expect(verified.map((c) => [...c.affectedDepartments].sort())).toEqual([
      ["DESIGN", "MARKETING"],
      ["DESIGN", "MARKETING", "SALES"],
      ["MARKETING", "SALES"],
    ]);
  });
});

describe("uploads", () => {
  it("rejects every invalid sample file with a 400", async () => {
    for (const path of ["sample-data/invalid/empty.txt", "sample-data/invalid/fake.pdf", "sample-data/invalid/wrong_type.docx"]) {
      expect(await statusOf(createVersion(designer, projectId, file(path)))).toBe(400);
    }
  });

  it("stores V1 and V2 as separate versions", async () => {
    await createVersion(designer, projectId, file("sample-data/alpha_project_a_v1.txt"));
    await createVersion(designer, projectId, file("sample-data/alpha_project_a_v2.txt"));
    const versions = await prisma.documentVersion.findMany({ where: { projectId }, orderBy: { versionNumber: "asc" } });
    expect(versions.map((v) => v.versionNumber)).toEqual([1, 2]);
    expect(versions[0].extractedText).toBe(V1);
  });
});

describe("comparison failure and retry", () => {
  const timingOut: ChangeDetector = {
    detect: async () => {
      throw new AiError("AI request timed out after 20s.");
    },
  };
  const invalidJson: ChangeDetector = {
    detect: async () => {
      throw new AiError("The AI returned an invalid response.");
    },
  };

  it("invalid AI JSON -> FAILED and no change items", async () => {
    const failed = await startComparison(designer, projectId, {}, invalidJson);
    expect(failed.status).toBe("FAILED");
    expect(failed.lastError).toBe("The AI returned an invalid response.");
    expect(await prisma.changeItem.count({ where: { comparisonId: failed.id } })).toBe(0);
  });

  it("timeout -> FAILED with lastError; retry with a working provider -> SUCCEEDED; versions untouched", async () => {
    const before = await prisma.documentVersion.findMany({ where: { projectId }, orderBy: { versionNumber: "asc" } });

    const failed = await startComparison(designer, projectId, {}, timingOut);
    expect(failed.status).toBe("FAILED");
    expect(failed.lastError).toMatch(/timed out/);

    const retried = await retryComparison(designer, failed.id, ruleBasedDetector);
    expect(retried.status).toBe("SUCCEEDED");
    expect(retried.attemptCount).toBe(3); // invalid JSON, timeout, then success
    expect(await prisma.changeItem.count({ where: { comparisonId: retried.id } })).toBe(3);

    const after = await prisma.documentVersion.findMany({ where: { projectId }, orderBy: { versionNumber: "asc" } });
    expect(after).toEqual(before);
  });

  it("comparing the same pair again reuses the successful result", async () => {
    const again = await startComparison(designer, projectId, {}, timingOut);
    expect(again.status).toBe("SUCCEEDED");
    expect(await prisma.changeItem.count()).toBe(3);
  });
});

describe("review decisions", () => {
  let reviewer: SessionUser;
  const change = (field: string) =>
    prisma.changeItem.findFirstOrThrow({ where: { field, comparison: { projectId } } });

  beforeAll(async () => {
    reviewer = await login("alpha.reviewer@alpha.test");
  });

  it("approve -> CurrentFact updated, one alert per department, one history row", async () => {
    const facade = await change("Entrance facade");
    await decide(reviewer, facade.id, { decision: "APPROVED", comment: "" });

    const fact = await prisma.currentFact.findUniqueOrThrow({
      where: { projectId_field: { projectId, field: "Entrance facade" } },
    });
    expect(fact.value).toBe("terracotta");

    const alerts = await prisma.alert.findMany({ where: { changeItemId: facade.id } });
    expect(alerts.map((a) => a.department).sort()).toEqual(["DESIGN", "MARKETING"]);
    expect(alerts[0].message).toBe(
      "Cedar Heights: Entrance facade changed from limestone to terracotta (approved by Alpha Reviewer)",
    );
    expect(await prisma.reviewDecision.count({ where: { changeItemId: facade.id } })).toBe(1);
  });

  it("second approve on the same change -> 409", async () => {
    const facade = await change("Entrance facade");
    expect(await statusOf(decide(reviewer, facade.id, { decision: "APPROVED", comment: "" }))).toBe(409);
    expect(await prisma.reviewDecision.count({ where: { changeItemId: facade.id } })).toBe(1);
  });

  it("reject without a comment -> 400 (Alpha requires a reason to reject)", async () => {
    const clubhouse = await change("Clubhouse area");
    expect(await statusOf(decide(reviewer, clubhouse.id, { decision: "REJECTED", comment: "" }))).toBe(400);
  });

  it("reject -> no CurrentFact, no alerts", async () => {
    const clubhouse = await change("Clubhouse area");
    await decide(reviewer, clubhouse.id, { decision: "REJECTED", comment: "Area not confirmed by the architect." });
    expect(
      await prisma.currentFact.findUnique({ where: { projectId_field: { projectId, field: "Clubhouse area" } } }),
    ).toBeNull();
    expect(await prisma.alert.count({ where: { changeItemId: clubhouse.id } })).toBe(0);
    expect((await change("Clubhouse area")).status).toBe("REJECTED");
  });

  it("Beta's config requires a comment on approve; Alpha's does not", async () => {
    const beta = await login("beta.reviewer@beta.test");
    const alpha = await login("alpha.reviewer@alpha.test");
    expect(beta.org.settings.approval.requireCommentOnApprove).toBe(true);
    expect(alpha.org.settings.approval.requireCommentOnApprove).toBe(false);
  });
});
