// Access control: no session -> 401, other organisation -> 404, wrong role -> 403.
// These call the same functions the API routes use.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { userFromToken, type SessionUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { assertCan, can } from "@/lib/permissions";
import { seedDemoData } from "@/lib/seed";
import { signSession } from "@/lib/session";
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

beforeAll(async () => {
  await resetTestDatabase();
  await seedDemoData("test-password-123");
  alphaProjectId = (await prisma.project.findFirstOrThrow({ where: { code: "A" } })).id;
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

describe("roles", () => {
  it("Marketing and Designer may not approve -> 403; Reviewer may", async () => {
    const marketing = await login("alpha.marketing@alpha.test");
    const designer = await login("alpha.designer@alpha.test");
    const reviewer = await login("alpha.reviewer@alpha.test");
    expect(await statusOf(() => assertCan(marketing, "approveChange"))).toBe(403);
    expect(await statusOf(() => assertCan(designer, "approveChange"))).toBe(403);
    expect(can(reviewer, "approveChange")).toBe(true);
  });
});
