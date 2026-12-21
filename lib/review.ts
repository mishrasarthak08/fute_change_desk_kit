// The approval workflow (docs/SPEC.md section 9).
//
// IMPORTANT: decide() is the ONLY code path that sets a change to APPROVED and the ONLY code
// that writes CurrentFact. Keep it that way: everything else just reads.
import { z } from "zod";
import type { SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/http";
import { assertCan } from "@/lib/permissions";

export const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  comment: z.string().trim().max(2000).default(""),
});

export async function decide(user: SessionUser, changeId: string, input: z.input<typeof decisionSchema>) {
  const { decision, comment } = decisionSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    // 1. Load the change inside the user's org. Another org's change is "not found".
    const change = await tx.changeItem.findFirst({
      where: { id: changeId, orgId: user.orgId },
      include: { project: { select: { name: true } } },
    });
    if (!change) throw notFound("Change");

    // 2. Role check: must be an approver role in this org's config (403 otherwise).
    assertCan(user, "approveChange");

    // 3. Comment rules come from the org config (Beta needs a comment on approve too).
    const { requireCommentOnApprove, requireCommentOnReject } = user.org.settings.approval;
    const commentRequired = decision === "APPROVED" ? requireCommentOnApprove : requireCommentOnReject;
    if (commentRequired && comment === "") {
      throw badRequest(`A comment is required to ${decision === "APPROVED" ? "approve" : "reject"} in ${user.org.name}.`);
    }

    // 4. Conditional update: only succeeds while the change is still pending.
    //    If two reviewers click at the same time, only one update matches; the other gets 409.
    const decidedAt = new Date();
    const updated = await tx.changeItem.updateMany({
      where: { id: change.id, orgId: user.orgId, status: "PENDING_REVIEW" },
      data: { status: decision, decidedAt },
    });
    if (updated.count === 0) throw conflict("This change has already been decided.");

    // 5. Append-only decision history.
    await tx.reviewDecision.create({
      data: { orgId: user.orgId, changeItemId: change.id, reviewerId: user.id, decision, comment },
    });

    // 6. Approved: update the project's current facts and alert each affected department.
    //    Rejected: nothing else changes.
    if (decision === "APPROVED") {
      await tx.currentFact.upsert({
        where: { projectId_field: { projectId: change.projectId, field: change.field } },
        create: {
          orgId: user.orgId,
          projectId: change.projectId,
          field: change.field,
          value: change.newValue,
          sourceChangeId: change.id,
        },
        update: { value: change.newValue, sourceChangeId: change.id },
      });
      const message = `${change.project.name}: ${change.field} changed from ${change.oldValue} to ${change.newValue} (approved by ${user.name})`;
      await tx.alert.createMany({
        data: change.departments.map((department) => ({
          orgId: user.orgId,
          projectId: change.projectId,
          changeItemId: change.id,
          department,
          message,
        })),
      });
    }

    return { id: change.id, status: decision, decidedAt };
  });
}
