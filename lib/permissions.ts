// Who may do what (docs/SPEC.md section 5). This is the ONLY place role rules live.
//
// To add a new action: add it to the Action type and to PERMISSIONS, then call
// assertCan(user, "yourAction") at the start of the service or route.
import { forbidden } from "@/lib/http";
import type { Role } from "@/lib/generated/prisma/enums";
import type { Department } from "@/lib/generated/prisma/enums";

export type Action =
  | "viewProjects" // projects, versions, current facts
  | "uploadVersion"
  | "runComparison" // run and retry
  | "viewPendingChanges"
  | "approveChange" // also needs the role to be in the org's approval.approverRoles
  | "viewFeed"
  | "viewAlerts";

const PERMISSIONS: Record<Action, Role[]> = {
  viewProjects: ["DESIGNER", "REVIEWER", "MARKETING", "SALES"],
  uploadVersion: ["DESIGNER"],
  runComparison: ["DESIGNER", "REVIEWER"],
  viewPendingChanges: ["DESIGNER", "REVIEWER"],
  approveChange: ["REVIEWER"],
  viewFeed: ["DESIGNER", "REVIEWER", "MARKETING", "SALES"],
  viewAlerts: ["DESIGNER", "REVIEWER", "MARKETING", "SALES"],
};

type UserLike = { role: Role; org: { settings: { approval: { approverRoles: Role[] } } } };

export function can(user: UserLike, action: Action): boolean {
  if (!PERMISSIONS[action].includes(user.role)) return false;
  if (action === "approveChange") {
    // The org config decides who approves, so a new client can change it without code.
    return user.org.settings.approval.approverRoles.includes(user.role);
  }
  return true;
}

/** Throws 403 if the user's role may not do this action. */
export function assertCan(user: UserLike, action: Action) {
  if (!can(user, action)) throw forbidden();
}

/** Which alert departments a role sees. Reviewers see all departments. */
export function departmentsForRole(role: Role): Department[] {
  switch (role) {
    case "DESIGNER":
      return ["DESIGN"];
    case "MARKETING":
      return ["MARKETING"];
    case "SALES":
      return ["SALES"];
    case "REVIEWER":
      return ["DESIGN", "MARKETING", "SALES"];
  }
}
