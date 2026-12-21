// Rule-based change finder. Two jobs:
//  1. Cross-check: confirms (or not) each change the AI reports (ruleCheck badge).
//  2. Mock provider: AI_PROVIDER=mock uses it instead of OpenAI (tests, offline demo).
//
// It splits text into sentences, reads "Label: value" pairs, and compares by label.
import fieldDepartments from "@/config/field-departments.json";
import type { AiChange, ChangeDetector, DetectResult } from "@/lib/ai/schema";

type Department = AiChange["affectedDepartments"][number];
type Fact = { label: string; value: string; sentence: string };

export const NOT_STATED = "(not stated)";

export function normalise(text: string) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

/** "Entrance facade: limestone." -> { "entrance facade": { label, value: "limestone", sentence } } */
export function parseFacts(text: string): Map<string, Fact> {
  const facts = new Map<string, Fact>();
  // A sentence ends at a full stop followed by whitespace or the end of the text,
  // so "1,200" or "1.5" inside a value does not split it.
  const sentences = text.split(/\.(?=\s|$)/).map((s) => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    const colon = sentence.indexOf(":");
    if (colon === -1) continue;
    const label = sentence.slice(0, colon).trim();
    const value = sentence.slice(colon + 1).trim();
    if (label && value) facts.set(normalise(label), { label, value, sentence });
  }
  return facts;
}

/** Labels whose value differs between the two texts (including labels in only one text). */
export function changedLabels(oldText: string, newText: string): Set<string> {
  const before = parseFacts(oldText);
  const after = parseFacts(newText);
  const changed = new Set<string>();
  for (const label of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(label)?.value;
    const b = after.get(label)?.value;
    if (a === undefined || b === undefined || normalise(a) !== normalise(b)) changed.add(label);
  }
  return changed;
}

export function departmentsFor(label: string): Department[] | null {
  const table = fieldDepartments as Record<string, unknown>;
  const found = table[normalise(label)];
  return Array.isArray(found) ? (found as Department[]) : null;
}

/** Full change list in the same shape the AI returns. */
export function ruleDiff(oldText: string, newText: string): AiChange[] {
  const before = parseFacts(oldText);
  const after = parseFacts(newText);
  return [...changedLabels(oldText, newText)].map((key) => {
    const a = before.get(key);
    const b = after.get(key);
    const label = (b ?? a)!.label;
    const departments = departmentsFor(label);
    const inBoth = Boolean(a && b);
    return {
      field: label,
      oldValue: a?.value ?? NOT_STATED,
      newValue: b?.value ?? NOT_STATED,
      evidenceOld: a?.sentence ?? "",
      evidenceNew: b?.sentence ?? "",
      affectedDepartments: departments ?? ["DESIGN"],
      impactBasis: inBoth && departments ? "INFERRED" : "UNCERTAIN",
      suggestedAction: `Review "${label}" and update affected materials to "${b?.value ?? NOT_STATED}".`,
      rationale: departments
        ? "From the field-to-department table (config/field-departments.json)."
        : "Field not in the department table; defaulted to Design.",
    };
  });
}

/** AI_PROVIDER=mock: deterministic, instant, no API key needed. */
export const ruleBasedDetector: ChangeDetector = {
  async detect(oldText: string, newText: string): Promise<DetectResult> {
    return { changes: ruleDiff(oldText, newText), model: "rule-based-mock" };
  },
};
