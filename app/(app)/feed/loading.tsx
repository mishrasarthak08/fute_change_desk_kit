// Shown while the feed loads: header, then a day numeral beside two entries.
import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading the feed">
      <Skeleton className="mb-3 h-3 w-36" />
      <Skeleton className="mb-12 h-12 w-96 max-w-full" />
      <div className="grid max-w-4xl gap-x-10 gap-y-4 md:grid-cols-[9rem_minmax(0,1fr)]">
        <Skeleton className="h-16 w-16" />
        <div className="space-y-8">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-8 w-4/5" />
              <Skeleton className="h-10 w-56" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
