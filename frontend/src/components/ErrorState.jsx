import { RefreshCw, WifiOff } from "lucide-react";

export default function ErrorState({ title = "We couldn't load this", message, onRetry, className = "" }) {
  return (
    <div role="alert" className={`flex flex-col items-center justify-center rounded-card border border-red-200/80 bg-white px-6 py-12 text-center shadow-card ${className}`}>
      <span aria-hidden="true" className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-100">
        <WifiOff size={22} strokeWidth={1.75} />
      </span>
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-ink-muted">{message}</p>}
      {onRetry && (
        <button type="button" className="btn-secondary mt-5" onClick={onRetry}>
          <RefreshCw aria-hidden="true" size={15} /> Try again
        </button>
      )}
    </div>
  );
}
