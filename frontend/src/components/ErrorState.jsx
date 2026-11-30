import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorState({ title = "We couldn't load this", message, onRetry, className = "" }) {
  return (
    <div role="alert" className={`flex flex-col items-center justify-center rounded-card border border-red-200 bg-red-50/60 px-6 py-10 text-center ${className}`}>
      <AlertCircle aria-hidden="true" className="mb-3 text-red-600" size={28} />
      <p className="text-base font-semibold text-ink">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-ink-muted">{message}</p>}
      {onRetry && (
        <button type="button" className="btn-secondary mt-4" onClick={onRetry}>
          <RefreshCw aria-hidden="true" size={16} /> Try again
        </button>
      )}
    </div>
  );
}
