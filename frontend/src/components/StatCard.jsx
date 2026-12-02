import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

const TONES = {
  primary: "bg-primary-50 text-primary ring-primary-100",
  lavender: "bg-lavender-50 text-lavender-700 ring-lavender-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  rose: "bg-rose-50 text-rose-700 ring-rose-100",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  navy: "bg-navy text-white ring-navy-700",
};

/**
 * KPI tile: icon, label, value (tabular numbers), optional hint and trend.
 * trend: { value: "+12%", direction: "up"|"down"|"flat", label?: "vs last week" }
 */
export default function StatCard({ icon: Icon, label, value, hint, tone = "primary", trend, children, className = "" }) {
  const TrendIcon = trend?.direction === "down" ? ArrowDownRight : trend?.direction === "flat" ? Minus : ArrowUpRight;
  const trendCls =
    trend?.direction === "down" ? "text-rose-700 bg-rose-50" : trend?.direction === "flat" ? "text-slate-600 bg-slate-100" : "text-emerald-700 bg-emerald-50";
  return (
    <div className={`card flex flex-col gap-3 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-subtle">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${TONES[tone] || TONES.primary}`}>
            <Icon aria-hidden="true" size={17} />
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="stat-value text-[26px] leading-none">{value}</p>
        {trend && (
          <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${trendCls}`}>
            <TrendIcon aria-hidden="true" size={13} />
            {trend.value}
            {trend.label && <span className="sr-only"> {trend.label}</span>}
          </span>
        )}
      </div>
      {hint && <p className="-mt-1 text-xs text-ink-subtle">{hint}</p>}
      {children}
    </div>
  );
}
