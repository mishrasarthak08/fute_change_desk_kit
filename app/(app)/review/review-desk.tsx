"use client";

// Two-pane review desk. Left: filters and a compact list (arrow keys move through it).
// Right: the selected change (change-detail.tsx) and the decision bar (decision-form.tsx).
// The selected change is kept in the URL as ?change=<id>, so a link opens the same change.
// On small screens the list comes first and the detail opens as a full-screen sheet.
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/ui";
import { ChangeDetail } from "./change-detail";
import { DecisionForm, type Decision } from "./decision-form";

export type DeskChange = {
  id: string;
  field: string;
  projectName: string;
  oldValue: string;
  newValue: string;
  status: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  evidenceOld: string;
  evidenceNew: string;
  evidenceVerified: boolean;
  impactBasis: "STATED" | "INFERRED" | "UNCERTAIN";
  ruleCheck: "CONFIRMED" | "NOT_CONFIRMED";
  departments: string[];
  suggestedAction: string;
  rationale: string;
  fromNumber: number | null;
  toNumber: number | null;
  fromVersionId: string | null;
  toVersionId: string | null;
  checks: { quoteInOld: boolean; quoteInNew: boolean; valueInQuote: boolean };
  decisions: { id: string; decision: Decision; reviewer: string; comment: string | null; createdAt: string }[];
};

type Props = {
  changes: DeskChange[];
  texts: Record<string, string>;
  initialId: string | null;
  canDecide: boolean;
  commentOnApprove: boolean;
  commentOnReject: boolean;
  filters: React.ReactNode;
};

const EASE = [0.16, 1, 0.3, 1] as const;

const DOT: Record<DeskChange["status"], { className: string; label: string }> = {
  PENDING_REVIEW: { className: "bg-amber-500", label: "Pending review" },
  APPROVED: { className: "bg-green-700", label: "Approved" },
  REJECTED: { className: "bg-red-700", label: "Rejected" },
};

export function ReviewDesk({ changes, texts, initialId, canDecide, commentOnApprove, commentOnReject, filters }: Props) {
  const router = useRouter();
  const list = useRef<HTMLUListElement>(null);
  const [selectedId, setSelectedId] = useState(initialId);
  // After a decision the decided change may leave the list; this is the one to show next.
  const [nextId, setNextId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(Boolean(initialId));
  // Decisions made here that the reloaded data does not show yet: they get the stamp.
  const [decided, setDecided] = useState<Record<string, Decision>>({});

  const selected = changes.find((c) => c.id === selectedId) ?? changes.find((c) => c.id === nextId) ?? changes[0] ?? null;
  // The stamp stays until the server data catches up (status no longer pending, or the change left the list).
  const stamp = selected && selected.status === "PENDING_REVIEW" ? decided[selected.id] : undefined;

  function select(id: string, openSheet = true) {
    setSelectedId(id);
    if (openSheet) setMobileOpen(true);
    const url = new URL(window.location.href);
    url.searchParams.set("change", id);
    window.history.replaceState(null, "", url);
  }

  function onListKey(event: React.KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const index = changes.findIndex((c) => c.id === selected?.id);
    const next = changes[Math.min(changes.length - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)))];
    if (!next) return;
    select(next.id, false);
    list.current?.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
  }

  function onDecided(change: DeskChange, decision: Decision) {
    const index = changes.findIndex((c) => c.id === change.id);
    setNextId((changes[index + 1] ?? changes[index - 1])?.id ?? null);
    setDecided((d) => ({ ...d, [change.id]: decision }));
    // Let the stamp land, then reload the data: with the default "pending" filter the
    // decided change leaves the list and the next one is selected.
    window.setTimeout(() => router.refresh(), 750);
  }

  // Escape closes the full-screen sheet on small screens.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[23rem_minmax(0,1fr)] xl:gap-14">
      <aside aria-label="Changes" className="lg:sticky lg:top-8">
        {filters}
        <p className="mt-6 mb-2 flex justify-between font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
          <span>
            {changes.length} {changes.length === 1 ? "change" : "changes"}
          </span>
          {changes.length > 1 && <span className="max-lg:hidden">↑ ↓ to move</span>}
        </p>
        {changes.length === 0 ? (
          <EmptyState>No changes match these filters. Run a comparison on a project page to create some.</EmptyState>
        ) : (
          <ul ref={list} onKeyDown={onListKey} className="-mx-1 space-y-1 p-1 lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto">
            <AnimatePresence initial={false}>
              {changes.map((change) => {
                const active = change.id === selected?.id;
                return (
                  <motion.li key={change.id} layout exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: EASE }}>
                    <button
                      data-id={change.id}
                      onClick={() => select(change.id)}
                      aria-current={active ? "true" : undefined}
                      className={`relative block w-full rounded-lg border px-4 py-3 text-left transition-colors duration-200 ${
                        active ? "border-line bg-paper" : "border-transparent hover:bg-paper/70"
                      }`}
                    >
                      {active && (
                        <motion.span layoutId="desk-selected" aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[var(--brand)]" transition={{ duration: 0.3, ease: EASE }} />
                      )}
                      <span className="flex items-center gap-2">
                        <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT[change.status].className}`} />
                        <span className="sr-only">{DOT[change.status].label}:</span>
                        <span className="truncate font-medium">{change.field}</span>
                        {!change.evidenceVerified && <ShieldAlert aria-label="Evidence not found" className="ml-auto size-4 shrink-0 text-amber-700" />}
                      </span>
                      <span className="mt-1 block truncate pl-4 font-mono text-xs text-muted">
                        {change.oldValue} → <span className="text-ink">{change.newValue}</span>
                      </span>
                      <span className="mt-0.5 block truncate pl-4 text-xs text-faint">{change.projectName}</span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </aside>

      {selected && (
        <section
          aria-label={`Change: ${selected.field}`}
          className={
            mobileOpen
              ? "max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:overflow-y-auto max-lg:bg-canvas max-lg:px-5 max-lg:pt-4 max-lg:animate-drawer-in"
              : "max-lg:hidden"
          }
        >
          <button onClick={() => setMobileOpen(false)} className="mb-6 inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted lg:hidden">
            <ArrowLeft aria-hidden className="size-4" /> All changes
          </button>
          <div className="relative">
            <motion.div key={selected.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
              <ChangeDetail change={selected} texts={texts} />
            </motion.div>
            <AnimatePresence>
              {stamp && (
                <motion.div
                  key="stamp"
                  aria-hidden
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="pointer-events-none absolute inset-x-0 top-28 z-20 flex justify-center"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 1.6, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, rotate: -8 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className={`rounded-md border-4 border-double bg-paper/90 px-7 py-2 font-mono text-4xl font-semibold tracking-[0.2em] uppercase sm:text-5xl ${
                      stamp === "APPROVED" ? "border-[var(--brand)] text-[var(--brand)]" : "border-red-700 text-red-700"
                    }`}
                  >
                    {stamp === "APPROVED" ? "Approved" : "Rejected"}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {canDecide && selected.status === "PENDING_REVIEW" && !stamp && (
            <DecisionForm
              key={selected.id}
              changeId={selected.id}
              field={selected.field}
              commentOnApprove={commentOnApprove}
              commentOnReject={commentOnReject}
              onDecided={(decision) => onDecided(selected, decision)}
            />
          )}
        </section>
      )}
    </div>
  );
}
