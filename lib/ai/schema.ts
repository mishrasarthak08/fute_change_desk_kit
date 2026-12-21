// The shape every change detector (OpenAI or rule-based) must return.
// The same zod schema is sent to OpenAI as the Structured Output format and used to
// validate whatever comes back, so a malformed answer is rejected, not trusted.
import { z } from "zod";

export const DEPARTMENTS = ["DESIGN", "MARKETING", "SALES"] as const;

export const aiChangeSchema = z.object({
  field: z.string(), // e.g. "Entrance facade"
  oldValue: z.string(),
  newValue: z.string(),
  evidenceOld: z.string(), // exact quote from the old version
  evidenceNew: z.string(), // exact quote from the new version
  affectedDepartments: z.array(z.enum(DEPARTMENTS)),
  impactBasis: z.enum(["STATED", "INFERRED", "UNCERTAIN"]),
  suggestedAction: z.string(), // one short sentence
  rationale: z.string(), // why these departments
});

export const aiResultSchema = z.object({ changes: z.array(aiChangeSchema) });

export type AiChange = z.infer<typeof aiChangeSchema>;

export type DetectResult = {
  changes: AiChange[];
  model: string;
  promptTokens?: number;
  completionTokens?: number;
  raw?: unknown; // the provider's raw answer, stored for debugging
};

/** Anything that can compare two document texts. */
export interface ChangeDetector {
  detect(oldText: string, newText: string): Promise<DetectResult>;
}

/** An error whose message is safe to show to users and store in Comparison.lastError. */
export class AiError extends Error {}
