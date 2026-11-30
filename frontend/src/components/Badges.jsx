import { CheckCircle2, Circle, CircleDashed, Flame, Gauge, Leaf } from "lucide-react";

const DIFF = {
  Easy: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: Leaf },
  Medium: { cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: Gauge },
  Hard: { cls: "bg-rose-50 text-rose-700 ring-rose-200", icon: Flame },
};

export function DifficultyBadge({ difficulty }) {
  const d = DIFF[difficulty] || { cls: "bg-slate-100 text-slate-700 ring-slate-200", icon: Circle };
  const Icon = d.icon;
  return (
    <span className={`badge ring-1 ring-inset ${d.cls}`}>
      <Icon aria-hidden="true" size={12} />
      {difficulty || "—"}
    </span>
  );
}

const STATUS = {
  Solved: { cls: "bg-emerald-50 text-emerald-700", icon: CheckCircle2 },
  Completed: { cls: "bg-emerald-50 text-emerald-700", icon: CheckCircle2 },
  Attempted: { cls: "bg-amber-50 text-amber-800", icon: CircleDashed },
  "Not Started": { cls: "bg-slate-100 text-slate-600", icon: Circle },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS["Not Started"];
  const Icon = s.icon;
  return (
    <span className={`badge ${s.cls}`}>
      <Icon aria-hidden="true" size={12} />
      {status}
    </span>
  );
}

const APP = {
  Saved: "bg-slate-100 text-slate-700",
  Applied: "bg-primary-50 text-primary-700",
  Interview: "bg-lavender text-lavender-700",
  Selected: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-rose-50 text-rose-700",
};

export function ApplicationStatusBadge({ status }) {
  return <span className={`badge ${APP[status] || APP.Saved}`}>{status}</span>;
}

export function SampleBadge() {
  return (
    <span className="badge bg-lavender text-lavender-700" title="Illustrative sample data, not a real opportunity">
      Sample data
    </span>
  );
}
