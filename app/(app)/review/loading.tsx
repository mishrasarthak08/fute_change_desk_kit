// Shown while the review desk loads: header, then the list pane and the detail pane.
import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading the review desk">
      <Skeleton className="mb-3 h-3 w-28" />
      <Skeleton className="mb-12 h-12 w-80 max-w-full" />
      <div className="grid gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[23rem_minmax(0,1fr)] xl:gap-14">
        <div className="space-y-3">
          <Skeleton className="h-14" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[74px]" />
          ))}
        </div>
        <div className="space-y-6 max-lg:hidden">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-32" />
          <div className="grid gap-5 md:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        </div>
      </div>
    </div>
  );
}
