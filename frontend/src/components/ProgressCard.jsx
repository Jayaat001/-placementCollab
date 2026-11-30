import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProgressBar from "./ProgressBar";

export default function ProgressCard({ title, description, completed = 0, total = 0, icon: Icon, to, actionLabel = "Open", unit = "completed" }) {
  return (
    <div className="card-pad flex h-full flex-col gap-4 transition-shadow hover:shadow-card-hover">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Icon aria-hidden="true" size={20} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{title}</h3>
          {description && <p className="mt-0.5 line-clamp-2 text-sm text-ink-subtle">{description}</p>}
        </div>
      </div>
      <div className="mt-auto space-y-3">
        <ProgressBar value={completed} max={total || 1} label={`${completed} of ${total} ${unit}`} />
        {to && (
          <Link to={to} className="link inline-flex items-center gap-1 text-sm" aria-label={`${actionLabel}: ${title}`}>
            {actionLabel} <ArrowRight aria-hidden="true" size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}
