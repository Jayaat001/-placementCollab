import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page = 1, limit = 20, total = 0, onPageChange }) {
  const pages = Math.max(1, Math.ceil((Number(total) || 0) / (Number(limit) || 1)));
  if (total <= limit) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-ink-subtle">
        Showing <span className="font-semibold text-ink">{from}–{to}</span> of <span className="font-semibold text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-secondary btn-sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          <ChevronLeft aria-hidden="true" size={15} /> Previous
        </button>
        <span className="text-sm text-ink-muted" aria-current="page">
          Page {page} of {pages}
        </span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => onPageChange(page + 1)} disabled={page >= pages}>
          Next <ChevronRight aria-hidden="true" size={15} />
        </button>
      </div>
    </nav>
  );
}
