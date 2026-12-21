// Placeholder shown by loading.tsx while a list page fetches its data.
// Not used under /projects: a loading boundary there would turn real 404s into 200s.
import { Skeleton } from "@/components/ui";

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-10 space-y-5">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
