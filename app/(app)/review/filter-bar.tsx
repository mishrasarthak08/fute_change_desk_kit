"use client";

// Filters for the review desk. A plain GET form (works without JavaScript); with JavaScript it
// applies as soon as a select changes. The page passes every URL value to changeFiltersSchema.
//
// To add a filter: add one entry to the list in filtersFor() below. `name` must be a field of
// changeFiltersSchema in lib/changes.ts. "department" is already there, so for it this is the
// only change; a brand-new field also needs one line in the schema and one in changesWhere.
import { button } from "@/components/ui";

type Option = [value: string, label: string];
type Filter = { name: string; label: string; options: Option[] };

function filtersFor(projects: { id: string; name: string }[]): Filter[] {
  return [
    { name: "status", label: "Status", options: [["PENDING_REVIEW", "Pending review"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"], ["all", "All statuses"]] },
    { name: "projectId", label: "Project", options: [["", "All projects"], ...projects.map((p): Option => [p.id, p.name])] },
  ];
}

type Props = { values: Record<string, string | undefined>; projects: { id: string; name: string }[] };

export function FilterBar({ values, projects }: Props) {
  return (
    <form onChange={(e) => e.currentTarget.requestSubmit()} className="grid grid-cols-2 gap-3" aria-label="Filter changes">
      {filtersFor(projects).map((filter) => (
        <label key={filter.name} className="min-w-0 font-mono text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
          {filter.label}
          <select
            name={filter.name}
            defaultValue={values[filter.name] ?? ""}
            className="mt-1 block w-full truncate rounded-lg border border-line bg-paper px-2.5 py-2 font-sans text-sm tracking-normal text-ink normal-case transition-colors duration-200 hover:border-faint focus:border-[var(--brand)] focus:outline-none"
          >
            {filter.options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <noscript>
        <button className={`${button.base} ${button.secondary}`}>Filter</button>
      </noscript>
    </form>
  );
}
