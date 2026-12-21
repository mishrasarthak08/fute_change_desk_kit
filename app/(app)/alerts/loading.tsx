// Shown while the alerts inbox loads: header, then a list of rows.
import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading alerts">
      <Skeleton className="mb-3 h-3 w-20" />
      <Skeleton className="mb-12 h-12 w-64" />
      <div className="max-w-3xl space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[76px]" />
        ))}
      </div>
    </div>
  );
}
