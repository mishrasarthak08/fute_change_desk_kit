// AI comparisons between two versions of a project (docs/SPEC.md section 8).
//
// Lifecycle: the Comparison row is saved as PENDING before the AI is called, then RUNNING.
//  - Success: change items are inserted and the status set to SUCCEEDED in ONE transaction.
//  - Failure (timeout, API error, bad JSON): status FAILED with a safe lastError, no change items.
//    Uploaded versions are never touched. The user can retry.
// A pair of versions that already SUCCEEDED is not re-run: the existing result is returned
// (no duplicate change items, no extra API cost).
import { z } from "zod";
import { getDetector } from "@/lib/ai/provider";
import { AiError, type ChangeDetector } from "@/lib/ai/schema";
import { verifyChanges } from "@/lib/ai/verify";
import type { SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { badRequest, conflict, notFound } from "@/lib/http";
import { assertCan } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";

export const startComparisonSchema = z.object({
  fromVersionId: z.string().optional(),
  toVersionId: z.string().optional(),
});

const MAX_CHARS = () => Number(process.env.AI_MAX_CHARS) || 20000;

/** Creates (or reuses) a comparison for two versions and runs it. Defaults to the latest two. */
export async function startComparison(
  user: SessionUser,
  projectId: string,
  input: z.infer<typeof startComparisonSchema>,
  detector: ChangeDetector = getDetector(),
) {
  assertCan(user, "runComparison");
  const project = await findProjectForUser(user, projectId);

  let fromId = input.fromVersionId;
  let toId = input.toVersionId;
  if (!fromId || !toId) {
    const latestTwo = await prisma.documentVersion.findMany({
      where: { projectId: project.id, orgId: user.orgId },
      orderBy: { versionNumber: "desc" },
      take: 2,
      select: { id: true },
    });
    if (latestTwo.length < 2) throw badRequest("Upload at least two versions before comparing.");
    [toId, fromId] = [latestTwo[0].id, latestTwo[1].id];
  }

  // Both versions must belong to this project and this organisation.
  const count = await prisma.documentVersion.count({
    where: { id: { in: [fromId, toId] }, projectId: project.id, orgId: user.orgId },
  });
  if (fromId === toId || count !== 2) throw badRequest("Choose two different versions of this project.");

  const existing = await prisma.comparison.findFirst({
    where: { orgId: user.orgId, fromVersionId: fromId, toVersionId: toId },
    orderBy: { createdAt: "desc" },
  });
  if (existing?.status === "SUCCEEDED") return existing; // reuse, no second AI call
  if (existing?.status === "FAILED") return runComparison(existing.id, detector);
  if (existing) throw conflict("This comparison is already running.");

  const comparison = await prisma.comparison.create({
    data: {
      orgId: user.orgId,
      projectId: project.id,
      fromVersionId: fromId,
      toVersionId: toId,
      status: "PENDING",
      createdById: user.id,
    },
  });
  return runComparison(comparison.id, detector);
}

/** Retry a FAILED comparison. */
export async function retryComparison(user: SessionUser, comparisonId: string, detector: ChangeDetector = getDetector()) {
  assertCan(user, "runComparison");
  const comparison = await prisma.comparison.findFirst({ where: { id: comparisonId, orgId: user.orgId } });
  if (!comparison) throw notFound("Comparison");
  if (comparison.status !== "FAILED") throw conflict("Only a failed comparison can be retried.");
  return runComparison(comparison.id, detector);
}

/** Calls the detector and records the outcome. Never throws for AI failures. */
async function runComparison(comparisonId: string, detector: ChangeDetector) {
  const comparison = await prisma.comparison.update({
    where: { id: comparisonId },
    data: { status: "RUNNING", attemptCount: { increment: 1 }, lastError: null },
    include: { fromVersion: true, toVersion: true, org: { select: { slug: true } } },
  });

  const max = MAX_CHARS();
  const oldText = comparison.fromVersion.extractedText.slice(0, max);
  const newText = comparison.toVersion.extractedText.slice(0, max);
  const truncated =
    comparison.fromVersion.extractedText.length > max || comparison.toVersion.extractedText.length > max;
  const started = Date.now();

  try {
    const result = await detector.detect(oldText, newText);
    const verified = verifyChanges(result.changes, oldText, newText);
    const durationMs = Date.now() - started;

    const saved = await prisma.$transaction(async (tx) => {
      await tx.changeItem.createMany({
        data: verified.map((c) => ({
          orgId: comparison.orgId,
          projectId: comparison.projectId,
          comparisonId: comparison.id,
          field: c.field,
          oldValue: c.oldValue,
          newValue: c.newValue,
          evidenceOld: c.evidenceOld,
          evidenceNew: c.evidenceNew,
          departments: c.affectedDepartments,
          suggestedAction: c.suggestedAction,
          rationale: c.rationale,
          impactBasis: c.impactBasis,
          evidenceVerified: c.evidenceVerified,
          ruleCheck: c.ruleCheck,
        })),
      });
      return tx.comparison.update({
        where: { id: comparison.id },
        data: {
          status: "SUCCEEDED",
          model: result.model,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          durationMs,
          truncated,
          rawResponse: (result.raw ?? null) as Prisma.InputJsonValue,
        },
      });
    });
    logComparison(saved.id, comparison.org.slug, "SUCCEEDED", durationMs, result.promptTokens, result.completionTokens);
    return saved;
  } catch (error) {
    // Only AiError messages are written for the user; anything else gets a generic message.
    const safeMessage = error instanceof AiError ? error.message : "Comparison failed unexpectedly. Please retry.";
    const durationMs = Date.now() - started;
    const failed = await prisma.comparison.update({
      where: { id: comparison.id },
      data: { status: "FAILED", lastError: safeMessage, durationMs, truncated },
    });
    logComparison(failed.id, comparison.org.slug, "FAILED", durationMs, undefined, undefined, safeMessage);
    if (!(error instanceof AiError)) console.error(error);
    return failed;
  }
}

// One JSON line per comparison so timeouts are easy to find in Render's logs.
// Never logs the API key or document text.
function logComparison(
  id: string,
  org: string,
  status: string,
  durationMs: number,
  promptTokens?: number,
  completionTokens?: number,
  error?: string,
) {
  console.log(JSON.stringify({ event: "comparison", id, org, status, durationMs, promptTokens, completionTokens, error }));
}

export async function getComparison(user: SessionUser, comparisonId: string) {
  assertCan(user, "viewPendingChanges");
  const comparison = await prisma.comparison.findFirst({
    where: { id: comparisonId, orgId: user.orgId },
    omit: { rawResponse: true }, // stored for debugging, not sent to the browser
    include: { changeItems: { orderBy: { createdAt: "asc" } } },
  });
  if (!comparison) throw notFound("Comparison");
  return comparison;
}

export async function listComparisons(user: SessionUser, projectId: string) {
  assertCan(user, "viewPendingChanges");
  const project = await findProjectForUser(user, projectId);
  return prisma.comparison.findMany({
    where: { projectId: project.id, orgId: user.orgId },
    orderBy: { createdAt: "desc" },
    include: {
      fromVersion: { select: { versionNumber: true } },
      toVersion: { select: { versionNumber: true } },
      _count: { select: { changeItems: true } },
    },
  });
}
