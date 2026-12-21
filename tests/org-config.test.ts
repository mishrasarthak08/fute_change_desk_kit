// The organisation config file is validated so a typo fails loudly instead of misbehaving.
import { describe, expect, it } from "vitest";
import { loadOrgFile, orgFileSchema } from "@/lib/org-config";

const validOrg = {
  slug: "gamma",
  name: "Gamma Homes",
  branding: { primaryColor: "#2F5D50", logoText: "GAMMA" },
  approval: { approverRoles: ["REVIEWER"], requireCommentOnReject: true, requireCommentOnApprove: false },
  limits: { maxUploadKb: 512, maxComparisonsPerDay: 10 },
  projects: [{ code: "G", name: "Willow Park" }],
};

describe("config/organizations.json", () => {
  it("is valid and contains Alpha and Beta", () => {
    const orgs = loadOrgFile();
    expect(orgs.map((o) => o.slug)).toEqual(["alpha", "beta"]);
  });

  it("gives Alpha and Beta different approval rules (Beta needs a comment on approve)", () => {
    const [alpha, beta] = loadOrgFile();
    expect(alpha.approval.requireCommentOnApprove).toBe(false);
    expect(beta.approval.requireCommentOnApprove).toBe(true);
  });
});

describe("orgFileSchema", () => {
  it("accepts a new organisation with no code change", () => {
    expect(orgFileSchema.safeParse([validOrg]).success).toBe(true);
  });

  it("rejects a misspelt key", () => {
    const typo = { ...validOrg, approval: { ...validOrg.approval, requireCommentOnAprove: true } };
    expect(orgFileSchema.safeParse([typo]).success).toBe(false);
  });

  it("rejects an unknown role", () => {
    const badRole = { ...validOrg, approval: { ...validOrg.approval, approverRoles: ["ADMIN"] } };
    expect(orgFileSchema.safeParse([badRole]).success).toBe(false);
  });

  it("rejects a colour that is not hex", () => {
    const badColour = { ...validOrg, branding: { ...validOrg.branding, primaryColor: "blue" } };
    expect(orgFileSchema.safeParse([badColour]).success).toBe(false);
  });

  it("rejects duplicate slugs", () => {
    expect(orgFileSchema.safeParse([validOrg, validOrg]).success).toBe(false);
  });
});
