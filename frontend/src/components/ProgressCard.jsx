import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import ProgressBar from "./ProgressBar";

export default function ProgressCard({ title, description, completed = 0, total = 0, icon: Icon, to, actionLabel = "Open", unit = "completed", badge }) {
  const done = total > 0 && completed >= total;
  return (
    <div className="card-interactive group relative flex h-full flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary ring-1 ring-inset ring-primary-100">
            <Icon aria-hidden="true" size={19} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-ink">{title}</h3>
            {done && <CheckCircle2 aria-label="Completed" size={16} className="shrink-0 text-emerald-600" />}
            {badge}
          </div>
          {description && <p className="mt-0.5 line-clamp-2 text-sm leading-6 text-ink-subtle">{description}</p>}
        </div>
      </div>
      <div className="mt-auto space-y-3">
        <ProgressBar value={completed} max={total || 1} label={`${completed} of ${total} ${unit}`} color={done ? "green" : "primary"} />
        {to && (
          <Link
            to={to}
            className="inline-flex items-center gap-1 rounded text-sm font-semibold text-primary after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
            aria-label={`${actionLabel}: ${title}`}
          >
            {actionLabel} <ArrowRight aria-hidden="true" size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
