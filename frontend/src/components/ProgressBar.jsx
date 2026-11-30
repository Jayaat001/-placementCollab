const COLORS = {
  primary: "bg-primary",
  green: "bg-emerald-600",
  lavender: "bg-lavender-600",
  amber: "bg-amber-500",
};

export default function ProgressBar({ value = 0, max = 100, label, showValue = true, color = "primary", size = "md" }) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round(((Number(value) || 0) / safeMax) * 100)));
  const height = size === "sm" ? "h-1.5" : "h-2.5";
  return (
    <div className="w-full">
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          {label && <span className="font-medium text-ink-muted">{label}</span>}
          {showValue && <span className="ml-auto font-semibold text-ink">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={`w-full overflow-hidden rounded-full bg-slate-200 ${height}`}
      >
        <div className={`${height} rounded-full ${COLORS[color] || COLORS.primary} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
