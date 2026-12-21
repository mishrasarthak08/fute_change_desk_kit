// Organisation settings: the zod schema for config/organizations.json.
//
// The JSON file is the single onboarding file for client organisations. `npm run org:sync`
// validates it with orgFileSchema and copies each organisation's settings into
// Organization.config in the database. At runtime the app reads settings from the database
// row (getOrgSettings), so a config change takes effect after running org:sync.
//
// To add a new setting: add it to orgSettingsSchema below, add it to every entry in
// config/organizations.json, run `npm run org:sync`, then read it via getOrgSettings(org).
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

export const ROLES = ["DESIGNER", "REVIEWER", "MARKETING", "SALES"] as const;
export const roleSchema = z.enum(ROLES);

// Everything except slug, name and projects. This is what is stored in Organization.config.
// strictObject: an unknown or misspelt key is an error, so typos fail loudly.
export const orgSettingsSchema = z.strictObject({
  branding: z.strictObject({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a hex colour like #1F4E79"),
    logoText: z.string().min(1).max(12),
  }),
  approval: z.strictObject({
    approverRoles: z.array(roleSchema).min(1),
    requireCommentOnReject: z.boolean(),
    requireCommentOnApprove: z.boolean(),
  }),
  limits: z.strictObject({
    maxUploadKb: z.number().int().positive(),
    maxComparisonsPerDay: z.number().int().positive(),
  }),
});

const projectEntrySchema = z.strictObject({
  code: z.string().min(1).max(20),
  name: z.string().min(1),
});

const orgEntrySchema = orgSettingsSchema.extend({
  slug: z.string().regex(/^[a-z0-9-]+$/, "lowercase letters, digits and dashes only"),
  name: z.string().min(1),
  projects: z.array(projectEntrySchema),
});

export const orgFileSchema = z
  .array(orgEntrySchema)
  .min(1)
  .refine((orgs) => new Set(orgs.map((o) => o.slug)).size === orgs.length, {
    message: "organisation slugs must be unique",
  });

export type OrgSettings = z.infer<typeof orgSettingsSchema>;
export type OrgEntry = z.infer<typeof orgEntrySchema>;

const CONFIG_PATH = path.join(process.cwd(), "config", "organizations.json");

/** Reads and validates the config file. Throws a readable error if anything is wrong. */
export function loadOrgFile(filePath = CONFIG_PATH): OrgEntry[] {
  const raw: unknown = JSON.parse(readFileSync(filePath, "utf8"));
  const result = orgFileSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid ${filePath}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** Splits a config entry into the part stored in Organization.config. */
export function settingsFromEntry(entry: OrgEntry): OrgSettings {
  return { branding: entry.branding, approval: entry.approval, limits: entry.limits };
}

/** Reads settings from an Organization row. Throws if the stored JSON is not valid. */
export function getOrgSettings(org: { config: unknown }): OrgSettings {
  return orgSettingsSchema.parse(org.config);
}
