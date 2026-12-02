const COLORS = {
  primary: "bg-primary",
  green: "bg-emerald-500",
  lavender: "bg-lavender-600",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  navy: "bg-navy",
};

export default function ProgressBar({ value = 0, max = 100, label, showValue = true, hideLabel = false, color = "primary", size = "md" }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round(((Number(value) || 0) / safeMax) * 100)));
  const height = size === "sm" ? "h-1.5" : "h-2";
  return (
    <div className="w-full">
      {((label && !hideLabel) || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          {label && !hideLabel && <span className="font-medium text-ink-muted">{label}</span>}
          {showValue && <span className="ml-auto font-semibold tabular-nums text-ink">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={`w-full overflow-hidden rounded-full bg-slate-200/80 ${height}`}
      >
        <div className={`${height} rounded-full ${COLORS[color] || COLORS.primary} transition-[width] duration-500 ease-out`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
