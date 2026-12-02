import { APP_STATUS_STYLES } from "../utils/statusStyles";
import { BadgeCheck, Briefcase, CheckCircle2, Circle, CircleDashed, Flame, FlaskConical, Gauge, GraduationCap, Leaf } from "lucide-react";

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
  Solved: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  Completed: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  Attempted: { cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: CircleDashed },
  "Not Started": { cls: "bg-slate-100 text-slate-600 ring-slate-200", icon: Circle },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS["Not Started"];
  const Icon = s.icon;
  return (
    <span className={`badge ring-1 ring-inset ${s.cls}`}>
      <Icon aria-hidden="true" size={12} />
      {status}
    </span>
  );
}


export function ApplicationStatusBadge({ status, prefix }) {
  const s = APP_STATUS_STYLES[status] || APP_STATUS_STYLES.Saved;
  return (
    <span className={`badge ${s.dashed ? "border border-dashed border-stone-400/80" : "ring-1 ring-inset"} ${s.pill}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {prefix ? `${prefix} · ${status}` : status}
    </span>
  );
}

export function SampleBadge({ compact = false }) {
  return (
    <span className="badge bg-lavender-50 text-lavender-700 ring-1 ring-inset ring-lavender-200" title="Illustrative sample data, not a real opportunity">
      <FlaskConical aria-hidden="true" size={11} />
      {compact ? "Sample" : "Sample data"}
    </span>
  );
}

const JOB_TYPE = {
  "Full-time": { cls: "bg-sky-50 text-sky-800 ring-sky-200", icon: Briefcase },
  Internship: { cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: GraduationCap },
  "Internship + PPO": { cls: "bg-teal-50 text-teal-800 ring-teal-200", icon: BadgeCheck },
};

export function JobTypeBadge({ type }) {
  const t = JOB_TYPE[type] || { cls: "bg-slate-100 text-slate-700 ring-slate-200", icon: Briefcase };
  const Icon = t.icon;
  return (
    <span className={`badge ring-1 ring-inset ${t.cls}`}>
      <Icon aria-hidden="true" size={12} />
      {type || "Role"}
    </span>
  );
}
