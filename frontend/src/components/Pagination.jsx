import { ChevronLeft, ChevronRight } from "lucide-react";

/** Pagination footer. `bare` drops the top margin when rendered inside a table footer. */
export default function Pagination({ page = 1, limit = 20, total = 0, onPageChange, bare = false }) {
  const pages = Math.max(1, Math.ceil((Number(total) || 0) / (Number(limit) || 1)));
  if (total <= limit) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <nav aria-label="Pagination" className={`flex flex-col items-center justify-between gap-3 sm:flex-row ${bare ? "" : "mt-5"}`}>
      <p className="text-sm tabular-nums text-ink-subtle">
        Showing{" "}
        <span className="font-semibold text-ink">
          {from}–{to}
        </span>{" "}
        of <span className="font-semibold text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-secondary btn-sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          <ChevronLeft aria-hidden="true" size={15} /> Previous
        </button>
        <span className="px-1 text-sm tabular-nums text-ink-muted" aria-current="page">
          Page {page} of {pages}
        </span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => onPageChange(page + 1)} disabled={page >= pages}>
          Next <ChevronRight aria-hidden="true" size={15} />
        </button>
      </div>
    </nav>
  );
}
