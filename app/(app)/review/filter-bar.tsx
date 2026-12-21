"use client";

// Filters for /review. A plain GET form (works without JavaScript); with JavaScript it
// applies as soon as a select changes. To add a filter: add a <select> here and the matching
// field in changeFiltersSchema (lib/changes.ts).
import { SlidersHorizontal } from "lucide-react";
import { button } from "@/components/ui";

type Props = { status: string; projectId: string; projects: { id: string; name: string }[] };

const select =
  "mt-1 block w-full min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-sm transition-colors duration-150 hover:border-faint focus:border-[var(--brand)] focus:outline-none";

export function FilterBar({ status, projectId, projects }: Props) {
  return (
    <form onChange={(e) => e.currentTarget.requestSubmit()} className="mb-8 flex flex-wrap items-end gap-4 rounded-xl border border-line bg-surface p-4 shadow-card">
      <SlidersHorizontal aria-hidden className="mb-2.5 hidden size-4 text-faint sm:block" />
      <label className="text-sm font-medium">
        Status
        <select name="status" defaultValue={status} className={select}>
          <option value="PENDING_REVIEW">Pending review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="all">All statuses</option>
        </select>
      </label>
      <label className="text-sm font-medium">
        Project
        <select name="projectId" defaultValue={projectId} className={select}>
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <noscript>
        <button className={`${button.base} ${button.secondary}`}>Filter</button>
      </noscript>
    </form>
  );
}
