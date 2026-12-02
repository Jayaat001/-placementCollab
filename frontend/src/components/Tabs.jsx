import { useRef } from "react";

const VARIANTS = {
  // Pill tabs (default) — category filters
  pills: {
    list: "-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-thin",
    tab: (active) =>
      `whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
        active ? "bg-navy text-white shadow-xs" : "bg-white text-ink-muted ring-1 ring-inset ring-line-strong hover:bg-slate-50 hover:text-ink"
      }`,
    count: (active) => (active ? "bg-white/15 text-white" : "bg-slate-100 text-ink-subtle"),
  },
  // Segmented control — view toggles
  segmented: {
    list: "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-slate-100 p-1 ring-1 ring-inset ring-line scrollbar-thin",
    tab: (active) =>
      `inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active ? "bg-white text-ink shadow-xs ring-1 ring-line" : "text-ink-subtle hover:text-ink"
      }`,
    count: (active) => (active ? "bg-slate-100 text-ink-muted" : "bg-slate-200/70 text-ink-subtle"),
  },
  // Underline tabs — page sections
  underline: {
    list: "flex gap-5 overflow-x-auto border-b border-line scrollbar-thin",
    tab: (active) =>
      `-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        active ? "border-primary text-ink" : "border-transparent text-ink-subtle hover:border-line-strong hover:text-ink"
      }`,
    count: (active) => (active ? "bg-primary-50 text-primary-700" : "bg-slate-100 text-ink-subtle"),
  },
};

/** Accessible tab list (buttons). tabs: [{ value, label, count?, icon? }]; variant: pills | segmented | underline */
export default function Tabs({ tabs, value, onChange, label = "Sections", className = "", variant = "pills" }) {
  const refs = useRef([]);
  const v = VARIANTS[variant] || VARIANTS.pills;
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
    <div role="tablist" aria-label={label} className={`${v.list} ${className}`}>
      {tabs.map((t, idx) => {
        const active = t.value === value;
        const Icon = t.icon;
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
            className={v.tab(active)}
          >
            {Icon && <Icon aria-hidden="true" size={15} />}
            {t.label}
            {t.count !== undefined && t.count !== null && (
              <span className={`ml-1.5 inline-flex min-w-[20px] justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums leading-[18px] ${v.count(active)}`}>
                <span className="sr-only">(</span>
                {t.count}
                <span className="sr-only">)</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
