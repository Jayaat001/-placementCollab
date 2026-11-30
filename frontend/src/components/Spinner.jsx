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
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-slate-200/80 ${className}`} />;
}

/** Full-section loading placeholder: a few skeleton cards plus an sr-only status. */
export function PageLoader({ label = "Loading content", cards = 4 }) {
  return (
    <div className="space-y-6">
      <span role="status" className="sr-only">
        {label}
      </span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card-pad space-y-3">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-7 w-1/3" />
            <Skeleton className="h-2 w-full" />
          </div>
        ))}
      </div>
      <div className="card-pad space-y-3">
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

export default Spinner;
