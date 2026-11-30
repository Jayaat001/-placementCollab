import { useId, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";

/**
 * Card wrapper for a chart: title, optional legend, empty state and an accessible
 * "view as table" alternative (table: { columns: [{key,label}], rows: [] }).
 */
export default function ChartCard({ title, description, legend, isEmpty = false, emptyMessage = "No data to show yet.", height = 260, table, children, className = "" }) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  return (
    <section className={`card-pad flex flex-col ${className}`} aria-label={title}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-ink-subtle">{description}</p>}
        </div>
        <div className="flex items-center gap-3">
          {legend && legend.length > 1 && !isEmpty && (
            <ul className="flex flex-wrap items-center gap-3 text-xs text-ink-muted" aria-label="Legend">
              {legend.map((l) => (
                <li key={l.label} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
                  {l.label}
                </li>
              ))}
            </ul>
          )}
          {table && !isEmpty && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              aria-expanded={showTable}
              aria-controls={tableId}
              onClick={() => setShowTable((s) => !s)}
            >
              <Table2 aria-hidden="true" size={14} /> {showTable ? "Hide table" : "View table"}
            </button>
          )}
        </div>
      </div>
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 text-center" style={{ minHeight: height }}>
          <BarChart3 aria-hidden="true" className="mb-2 text-slate-300" size={28} />
          <p className="text-sm text-ink-subtle">{emptyMessage}</p>
        </div>
      ) : (
        <div style={{ width: "100%", height }} aria-hidden={showTable ? "true" : undefined}>
          {children}
        </div>
      )}
      {table && showTable && !isEmpty && (
        <div id={tableId} className="mt-4 max-h-64 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{title} data</caption>
            <thead className="sticky top-0 bg-slate-50 text-ink-subtle">
              <tr>
                {table.columns.map((c) => (
                  <th key={c.key} scope="col" className="px-3 py-2 font-semibold">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {table.columns.map((c) => (
                    <td key={c.key} className="px-3 py-1.5 text-ink">
                      {r[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
