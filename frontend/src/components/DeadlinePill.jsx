import { Clock, Lock } from "lucide-react";
import { deadlineInfo } from "../utils/dates";
import { formatDate } from "../utils/format";

const TONES = {
  urgent: "bg-red-50 text-red-700 ring-red-200",
  soon: "bg-amber-50 text-amber-800 ring-amber-200",
  open: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  closed: "bg-slate-100 text-slate-600 ring-slate-200",
  unknown: "bg-slate-100 text-slate-600 ring-slate-200",
};

/** "Closes in 3 days" (red when 2 days or less), grey "Closed" once the deadline has passed. */
export default function DeadlinePill({ deadline, status, className = "" }) {
  const info = deadlineInfo(deadline, { closed: status === "closed" });
  const Icon = info.state === "closed" ? Lock : Clock;
  return (
    <span
      className={`badge ring-1 ring-inset ${TONES[info.state]} ${className}`}
      title={deadline ? `Deadline: ${formatDate(deadline, { day: "numeric", month: "short", year: "numeric" })}` : undefined}
    >
      <Icon aria-hidden="true" size={12} />
      {info.label}
    </span>
  );
}
