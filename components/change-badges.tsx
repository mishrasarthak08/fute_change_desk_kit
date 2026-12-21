// The warning/trust badges for one change item (docs/SPEC.md section 8).
// Each badge has text, so the meaning never depends on colour alone.
type BadgeInput = {
  evidenceVerified: boolean;
  impactBasis: "STATED" | "INFERRED" | "UNCERTAIN";
  ruleCheck: "CONFIRMED" | "NOT_CONFIRMED";
};

function Badge({ tone, children }: { tone: "good" | "info" | "warn"; children: React.ReactNode }) {
  const tones = {
    good: "border-green-700 text-green-800 bg-green-50",
    info: "border-blue-700 text-blue-800 bg-blue-50",
    warn: "border-amber-700 text-amber-900 bg-amber-50",
  };
  return <span className={`rounded border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function ChangeBadges({ change }: { change: BadgeInput }) {
  return (
    <span className="flex flex-wrap gap-1">
      {change.evidenceVerified ? (
        <Badge tone="good">Verified evidence</Badge>
      ) : (
        <Badge tone="warn">Evidence not found in document</Badge>
      )}
      {change.impactBasis === "INFERRED" && <Badge tone="info">Inferred impact</Badge>}
      {change.impactBasis === "UNCERTAIN" && <Badge tone="warn">Uncertain - check manually</Badge>}
      {change.ruleCheck === "NOT_CONFIRMED" && <Badge tone="warn">Not confirmed by rule check</Badge>}
    </span>
  );
}
