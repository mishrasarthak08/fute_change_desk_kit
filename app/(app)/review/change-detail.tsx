"use client";

// The right pane of the review desk: everything a reviewer needs to judge one change.
// Display only; the decision itself is posted by decision-form.tsx.
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { PaperSheet } from "@/components/paper-drawer";
import { StatusBadge } from "@/components/status-badge";
import { DepartmentChip, Eyebrow, SectionLabel } from "@/components/ui";
import type { DeskChange } from "./review-desk";

/** Splits two values into words and marks the ones that differ (longest common subsequence). */
function wordDiff(before: string, after: string) {
  const a = before.split(/(\s+)/);
  const b = after.split(/(\s+)/);
  const same: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);

  const old: { text: string; changed: boolean }[] = [];
  const now: { text: string; changed: boolean }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      old.push({ text: a[i++], changed: false });
      now.push({ text: b[j++], changed: false });
    } else if (j < b.length && (i === a.length || same[i][j + 1] >= same[i + 1][j])) {
      now.push({ text: b[j++], changed: true });
    } else {
      old.push({ text: a[i++], changed: true });
    }
  }
  return { old, now };
}

/** Finds the quote in the document, ignoring case and differences in spacing. */
function findQuote(text: string, quote: string) {
  if (!quote.trim()) return null;
  const pattern = quote.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const match = new RegExp(pattern, "i").exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

/** One version's full text on a paper sheet, with the evidence quote highlighted and scrolled to. */
function DocumentSheet({ label, text, quote }: { label: string; text: string; quote: string }) {
  const sheet = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const found = findQuote(text, quote);

  useEffect(() => {
    if (!sheet.current || !mark.current) return;
    sheet.current.scrollTop = Math.max(0, mark.current.offsetTop - sheet.current.clientHeight / 3);
  }, [text, quote]);

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-center justify-between gap-2">
        <Eyebrow>{label}</Eyebrow>
        {!found && quote && <span className="text-xs font-medium text-amber-800">Quote not found in this text</span>}
        {!quote && <span className="text-xs text-muted">No quote: field not in this version</span>}
      </figcaption>
      <div ref={sheet} className="max-h-72 overflow-y-auto rounded-lg">
        <PaperSheet>
          {found ? (
            <>
              {text.slice(0, found.start)}
              <mark ref={mark} className="rounded-sm bg-[var(--brand-soft)] px-0.5 text-ink shadow-[inset_0_-2px_0_var(--brand)]">
                {text.slice(found.start, found.end)}
              </mark>
              {text.slice(found.end)}
            </>
          ) : (
            text || "Text not available."
          )}
        </PaperSheet>
      </div>
    </figure>
  );
}

const BASIS: Record<DeskChange["impactBasis"], string> = {
  STATED: "Stated: both documents say this directly, and the quotes back it up.",
  INFERRED: "Inferred: the documents do not say who is affected, so the AI judged the departments.",
  UNCERTAIN: "Uncertain: something could not be checked. Read both documents before you decide.",
};

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      {ok ? (
        <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700" />
      ) : (
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
      )}
      <span>
        {children}
        <span className="sr-only">{ok ? ": yes" : ": no"}</span>
      </span>
    </li>
  );
}

export function ChangeDetail({ change, texts }: { change: DeskChange; texts: Record<string, string> }) {
  const diff = wordDiff(change.oldValue, change.newValue);
  const from = change.fromNumber ? `Version ${change.fromNumber}` : "Older version";
  const to = change.toNumber ? `Version ${change.toNumber}` : "Newer version";

  return (
    <div className="space-y-10">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Eyebrow>
            {change.projectName}
            {change.fromNumber && ` · V${change.fromNumber} → V${change.toNumber}`}
          </Eyebrow>
          <StatusBadge status={change.status} />
        </div>
        <h2 className="mt-3 font-display text-[40px] leading-[1.02] tracking-[-0.02em] text-balance sm:text-5xl">{change.field}</h2>
      </header>

      {/* Before / after, with the words that changed marked */}
      <div className="grid overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2" style={{ gap: 1 }}>
        <div className="bg-paper p-5 sm:p-6">
          <Eyebrow>Before · {from}</Eyebrow>
          <p className="mt-2 font-display text-2xl text-muted sm:text-3xl">
            {diff.old.map((part, k) =>
              part.changed ? (
                <del key={k} className="decoration-red-700/50 decoration-2">
                  {part.text}
                </del>
              ) : (
                <span key={k}>{part.text}</span>
              ),
            )}
          </p>
        </div>
        <div className="bg-paper p-5 sm:p-6">
          <Eyebrow>After · {to}</Eyebrow>
          <p className="mt-2 font-display text-2xl sm:text-3xl">
            {diff.now.map((part, k) =>
              part.changed ? (
                <ins key={k} className="rounded-sm bg-[var(--brand-soft)] px-1 no-underline shadow-[inset_0_-2px_0_var(--brand)]">
                  {part.text}
                </ins>
              ) : (
                <span key={k}>{part.text}</span>
              ),
            )}
          </p>
        </div>
      </div>

      <section aria-label="The two documents">
        <SectionLabel>Evidence in the documents</SectionLabel>
        <div className="grid gap-5 md:grid-cols-2">
          <DocumentSheet label={from} text={change.fromVersionId ? texts[change.fromVersionId] ?? "" : ""} quote={change.evidenceOld} />
          <DocumentSheet label={to} text={change.toVersionId ? texts[change.toVersionId] ?? "" : ""} quote={change.evidenceNew} />
        </div>
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-10">
          <section aria-label="Trust checks">
            <SectionLabel>Can you trust it?</SectionLabel>
            <ul className="space-y-2">
              <Check ok={change.checks.quoteInOld}>Quote found in {from.toLowerCase()}</Check>
              <Check ok={change.checks.quoteInNew}>Quote found in {to.toLowerCase()}</Check>
              <Check ok={change.checks.valueInQuote}>Value appears in quote</Check>
              <Check ok={change.ruleCheck === "CONFIRMED"}>Confirmed by rule check</Check>
            </ul>
            <p className="mt-4 max-w-[60ch] text-sm text-muted">{BASIS[change.impactBasis]}</p>
          </section>

          <section aria-label="Departments">
            <SectionLabel>Who needs to know</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {change.departments.map((d) => (
                <DepartmentChip key={d} department={d} />
              ))}
            </div>
          </section>

          <section aria-label="Decision history">
            <SectionLabel>Decision history</SectionLabel>
            {change.decisions.length === 0 ? (
              <p className="text-sm text-muted">No decisions yet.</p>
            ) : (
              <ol className="space-y-4 border-l border-line pl-5">
                {change.decisions.map((d) => (
                  <li key={d.id} className="relative">
                    <span aria-hidden className={`absolute top-1.5 -left-[24.5px] size-2 rounded-full ${d.decision === "APPROVED" ? "bg-green-700" : "bg-red-700"}`} />
                    <p className="text-sm">
                      <strong className="font-medium">{d.decision === "APPROVED" ? "Approved" : "Rejected"}</strong> by {d.reviewer}
                    </p>
                    <p className="font-mono text-xs text-muted">{d.createdAt}</p>
                    {d.comment && <blockquote className="mt-1 text-sm text-muted">&ldquo;{d.comment}&rdquo;</blockquote>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Suggested action, set like a note in the margin */}
        <aside aria-label="Suggested action" className="border-l-2 border-[var(--brand)] pl-4 xl:mt-9">
          <Eyebrow>Suggested action</Eyebrow>
          <p className="mt-2 font-display text-lg leading-snug">{change.suggestedAction}</p>
          {change.rationale && <p className="mt-2 text-sm text-muted">{change.rationale}</p>}
        </aside>
      </div>
    </div>
  );
}
