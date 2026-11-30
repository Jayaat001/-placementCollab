const TONES = {
  primary: "bg-primary-50 text-primary",
  lavender: "bg-lavender text-lavender-700",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-700",
  slate: "bg-slate-100 text-slate-700",
};

export default function StatCard({ icon: Icon, label, value, hint, tone = "primary", children }) {
  return (
    <div className="card-pad flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-subtle">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[tone] || TONES.primary}`}>
            <Icon aria-hidden="true" size={18} />
          </span>
        )}
      </div>
      <p className="text-2xl font-bold tracking-tight text-ink">{value}</p>
      {hint && <p className="text-xs text-ink-subtle">{hint}</p>}
      {children}
    </div>
  );
}
