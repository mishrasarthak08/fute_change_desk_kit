// The trust badges for one change item (docs/SPEC.md section 8).
// Each badge has text, so the meaning never depends on colour alone. Hover or keyboard focus
// shows a short explanation.
import { CircleHelp, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert, type LucideIcon } from "lucide-react";

type BadgeInput = {
  id: string;
  evidenceVerified: boolean;
  impactBasis: "STATED" | "INFERRED" | "UNCERTAIN";
  ruleCheck: "CONFIRMED" | "NOT_CONFIRMED";
};

const TONES = {
  good: "border-green-200 bg-green-50 text-green-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
  warn: "border-amber-200 bg-amber-50 text-amber-900",
};

function Badge({ id, tone, icon: Icon, label, help }: { id: string; tone: keyof typeof TONES; icon: LucideIcon; label: string; help: string }) {
  return (
    <span className="group relative inline-flex">
      <span
        tabIndex={0}
        aria-describedby={id}
        className={`inline-flex cursor-help items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}
      >
        <Icon aria-hidden className="size-3.5" />
        {label}
      </span>
      <span
        role="tooltip"
        id={id}
        className="pointer-events-none invisible absolute bottom-full left-0 z-20 mb-2 w-64 rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed font-normal text-white opacity-0 shadow-raised transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        {help}
      </span>
    </span>
  );
}

export function ChangeBadges({ change }: { change: BadgeInput }) {
  const id = (kind: string) => `badge-${change.id}-${kind}`;
  return (
    <span className="flex flex-wrap gap-1.5">
      {change.evidenceVerified ? (
        <Badge id={id("ev")} tone="good" icon={ShieldCheck} label="Verified" help="Both evidence quotes were found word for word in the two documents, and each value appears in its quote." />
      ) : (
        <Badge id={id("ev")} tone="warn" icon={ShieldAlert} label="Evidence not found" help="At least one quote or value could not be found in its document. Check the documents by hand before approving." />
      )}
      {change.impactBasis === "INFERRED" && (
        <Badge id={id("imp")} tone="info" icon={Sparkles} label="Inferred" help="The documents do not say who is affected. The AI judged which departments need to know." />
      )}
      {change.impactBasis === "UNCERTAIN" && (
        <Badge id={id("imp")} tone="warn" icon={CircleHelp} label="Uncertain" help="The AI is not sure about this change, for example a field that appears in only one version. Check it manually." />
      )}
      {change.ruleCheck === "NOT_CONFIRMED" && (
        <Badge id={id("rule")} tone="warn" icon={TriangleAlert} label="Rule check differs" help="The simple Label: value parser did not see this field change. The AI may have misread the text." />
      )}
    </span>
  );
}
