import EmptyState from "./EmptyState";
import { Skeleton } from "./Spinner";

/**
 * Responsive table: horizontally scrolls on narrow screens.
 * columns: [{ key, header, render?(row), className?, headerClassName? }]
 */
export default function DataTable({ columns, rows = [], rowKey = "_id", loading = false, caption, emptyTitle = "No records found", emptyDescription }) {
  if (!loading && rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-ink-subtle">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.headerClassName || ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <tr key={`sk-${i}`}>
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-3">
                        <Skeleton className="h-4 w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={row[rowKey]} className="transition-colors hover:bg-slate-50/70">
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
    </div>
  );
}
