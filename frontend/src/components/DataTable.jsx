import EmptyState from "./EmptyState";
import Pagination from "./Pagination";
import { Skeleton } from "./Spinner";

/**
 * Responsive table card: horizontally scrolls on narrow screens, with an optional pagination footer.
 * columns: [{ key, header, render?(row), className?, headerClassName? }]
 * pagination: { page, limit, total, onPageChange }
 */
export default function DataTable({
  columns,
  rows = [],
  rowKey = "_id",
  loading = false,
  caption,
  emptyTitle = "No records found",
  emptyDescription,
  emptyIcon,
  emptyAction,
  pagination,
  toolbar,
  minWidth = 640,
}) {
  if (!loading && rows.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }
  const showFooter = pagination && Number(pagination.total) > Number(pagination.limit);
  return (
    <div className="card overflow-hidden">
      {toolbar && <div className="border-b border-line px-4 py-3">{toolbar}</div>}
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="border-b border-line bg-slate-50/80">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.04em] text-ink-subtle ${c.headerClassName || ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`sk-${i}`}>
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={row[rowKey]} className="transition-colors hover:bg-slate-50/80">
                    {columns.map((c) => (
                      <td key={c.key} className={`px-4 py-3 align-middle text-ink ${c.className || ""}`}>
                        {c.render ? c.render(row) : row[c.key]}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {showFooter && (
        <div className="border-t border-line bg-slate-50/50 px-4 py-3">
          <Pagination {...pagination} bare />
        </div>
      )}
    </div>
  );
}
