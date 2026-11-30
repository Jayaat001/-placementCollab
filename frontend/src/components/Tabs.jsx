import { useRef } from "react";

/** Accessible tab list (buttons). tabs: [{ value, label, count? }] */
export default function Tabs({ tabs, value, onChange, label = "Sections", className = "" }) {
  const refs = useRef([]);
  const onKeyDown = (e, idx) => {
    let next = null;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = tabs.length - 1;
    if (next !== null) {
      e.preventDefault();
      refs.current[next]?.focus();
      onChange(tabs[next].value);
    }
  };
  return (
    <div role="tablist" aria-label={label} className={`-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 ${className}`}>
      {tabs.map((t, idx) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => (refs.current[idx] = el)}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKeyDown(e, idx)}
            className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active ? "bg-primary text-white shadow-sm" : "bg-white text-ink-muted ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:text-ink"
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className={`ml-1.5 text-xs ${active ? "text-white/80" : "text-ink-subtle"}`}>({t.count})</span>}
          </button>
        );
      })}
    </div>
  );
}
