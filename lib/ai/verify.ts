// Hallucination guard (docs/SPEC.md section 8). Runs on every change the AI returns.
//  1. Each evidence quote must really appear in its document, and each value in its quote.
//     If not: evidenceVerified = false and impactBasis is forced to UNCERTAIN.
//  2. Changes where old and new values are the same are dropped.
//  3. The rule-based parser checks independently whether that field changed (ruleCheck).
//  4. Departments = the AI's list plus the org's own table (config/field-departments.json), so a
//     known field always alerts the teams the table names, even if the AI forgets one.
//     An unknown field the AI gives no department for goes to DESIGN.
import { changedLabels, departmentsFor, normalise, NOT_STATED } from "@/lib/ai/rule-parser";
import type { AiChange } from "@/lib/ai/schema";

export type VerifiedChange = AiChange & {
  evidenceVerified: boolean;
  ruleCheck: "CONFIRMED" | "NOT_CONFIRMED";
};

function quoteFound(quote: string, documentText: string, value: string) {
  if (value === NOT_STATED) return true; // nothing to quote for a field missing from this version
  const q = normalise(quote);
  return q.length > 0 && normalise(documentText).includes(q) && q.includes(normalise(value));
}

export function verifyChanges(changes: AiChange[], oldText: string, newText: string): VerifiedChange[] {
  const ruleChanged = changedLabels(oldText, newText);

  return changes
    .filter((c) => normalise(c.oldValue) !== normalise(c.newValue))
    .map((c) => {
      const evidenceVerified =
        quoteFound(c.evidenceOld, oldText, c.oldValue) && quoteFound(c.evidenceNew, newText, c.newValue);
      const fromTable = departmentsFor(c.field) ?? [];
      const departments = [...new Set([...c.affectedDepartments, ...fromTable])];
      const added = departments.length > c.affectedDepartments.length;
      return {
        ...c,
        affectedDepartments: departments.length > 0 ? departments : ["DESIGN"],
        rationale: added ? `${c.rationale} Departments also taken from config/field-departments.json.`.trim() : c.rationale,
        evidenceVerified,
        impactBasis: evidenceVerified ? c.impactBasis : "UNCERTAIN",
        ruleCheck: ruleChanged.has(normalise(c.field)) ? "CONFIRMED" : "NOT_CONFIRMED",
      };
    });
}
