// Document versions: upload validation and org-scoped reads (docs/SPEC.md section 7).
//
// Only .txt files are accepted (PDF support was cut; see README "Known limitations").
// Versions are never updated or deleted: each upload becomes version max + 1.
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/http";
import { assertCan } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";
import type { SessionUser } from "@/lib/auth";

export type UploadedFile = { name: string; type: string; bytes: Buffer };

/**
 * Checks an upload and returns its text, or throws a 400 with a friendly message.
 * To add a validation rule, add another check here (and a case in the tests).
 */
export function validateUpload(file: UploadedFile, maxUploadKb: number): string {
  if (!file.name.toLowerCase().endsWith(".txt")) {
    throw badRequest("Only .txt files are supported.");
  }
  // Browsers usually send text/plain for .txt; some send nothing. Anything else is suspicious.
  if (file.type && file.type !== "text/plain") {
    throw badRequest(`Expected a plain text file, got ${file.type}.`);
  }
  if (file.bytes.length === 0) {
    throw badRequest("The file is empty.");
  }
  if (file.bytes.length > maxUploadKb * 1024) {
    throw badRequest(`The file is larger than the ${maxUploadKb} KB limit.`);
  }
  let text: string;
  try {
    // fatal: true makes invalid UTF-8 throw instead of being silently replaced.
    text = new TextDecoder("utf-8", { fatal: true }).decode(file.bytes);
  } catch {
    throw badRequest("The file is not valid UTF-8 text.");
  }
  if (text.includes("\u0000")) {
    throw badRequest("The file looks binary, not text.");
  }
  if (text.trim() === "") {
    throw badRequest("The file has no text.");
  }
  return text;
}

export async function createVersion(user: SessionUser, projectId: string, file: UploadedFile) {
  assertCan(user, "uploadVersion");
  const project = await findProjectForUser(user, projectId);
  const text = validateUpload(file, user.org.settings.limits.maxUploadKb);

  try {
    return await prisma.$transaction(async (tx) => {
      const latest = await tx.documentVersion.aggregate({
        where: { projectId: project.id },
        _max: { versionNumber: true },
      });
      return tx.documentVersion.create({
        data: {
          orgId: user.orgId,
          projectId: project.id,
          versionNumber: (latest._max.versionNumber ?? 0) + 1,
          fileName: file.name,
          mimeType: "text/plain",
          sizeBytes: file.bytes.length,
          originalContent: new Uint8Array(file.bytes),
          extractedText: text,
          contentHash: createHash("sha256").update(file.bytes).digest("hex"),
          uploadedById: user.id,
        },
        select: versionSummarySelect,
      });
    });
  } catch (error) {
    // Two uploads at the same moment both picked the same number; the unique index stopped one.
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      throw conflict("Another version was uploaded at the same time. Please try again.");
    }
    throw error;
  }
}

// Everything except the raw bytes and full text, for lists.
const versionSummarySelect = {
  id: true,
  versionNumber: true,
  fileName: true,
  sizeBytes: true,
  createdAt: true,
  uploadedBy: { select: { name: true } },
} as const;

export async function listVersions(user: SessionUser, projectId: string) {
  assertCan(user, "viewProjects");
  const project = await findProjectForUser(user, projectId);
  return prisma.documentVersion.findMany({
    where: { projectId: project.id, orgId: user.orgId },
    orderBy: { versionNumber: "desc" },
    select: versionSummarySelect,
  });
}

export async function getVersion(user: SessionUser, projectId: string, versionId: string) {
  assertCan(user, "viewProjects");
  const project = await findProjectForUser(user, projectId);
  const version = await prisma.documentVersion.findFirst({
    where: { id: versionId, projectId: project.id, orgId: user.orgId },
    select: { ...versionSummarySelect, extractedText: true },
  });
  if (!version) throw notFound("Version");
  return version;
}

export async function listCurrentFacts(user: SessionUser, projectId: string) {
  assertCan(user, "viewProjects");
  const project = await findProjectForUser(user, projectId);
  return prisma.currentFact.findMany({
    where: { projectId: project.id, orgId: user.orgId },
    orderBy: { field: "asc" },
  });
}
