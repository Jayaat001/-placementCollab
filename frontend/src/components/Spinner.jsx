import { Loader2 } from "lucide-react";

export function Spinner({ size = 18, className = "", label = "Loading" }) {
  return (
    <span role="status" className={`inline-flex items-center ${className}`}>
      <Loader2 aria-hidden="true" size={size} className="animate-spin text-primary" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({ className = "h-4 w-full" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} />;
}

/** Grid of skeleton cards for list pages. */
export function CardGridSkeleton({ count = 6, label = "Loading", className = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" }) {
  return (
    <div className={className} role="status" aria-label={label}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Full-section loading placeholder: header, KPI tiles and a content block, plus an sr-only status. */
export function PageLoader({ label = "Loading content", cards = 4 }) {
  return (
    <div className="space-y-6">
      <span role="status" className="sr-only">
        {label}
      </span>
      <div className="space-y-2.5" aria-hidden="true">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="flex justify-between">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-1/3" />
            <Skeleton className="h-1.5 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card space-y-3 p-6 xl:col-span-2">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="card space-y-3 p-6">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}

export default Spinner;
