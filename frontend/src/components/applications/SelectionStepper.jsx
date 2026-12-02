import { Check, MinusCircle, X } from "lucide-react";
import { selectionSteps } from "../../utils/applicationWorkflow";

const DOT = {
  complete: "bg-primary text-white ring-primary",
  current: "bg-white text-primary ring-primary ring-2 shadow-focus",
  upcoming: "bg-white text-ink-faint ring-line-strong",
  stopped: "bg-rose-600 text-white ring-rose-600",
  muted: "bg-slate-100 text-ink-faint ring-line",
};
const STATE_TEXT = {
  complete: "completed",
  current: "current step",
  upcoming: "upcoming",
  stopped: "not selected at this step",
  muted: "not reached",
};

/**
 * "Selection progress" stepper built from job.rounds + currentRound + status.
 * Vertical list (works at every width); `compact` tightens spacing for drawers.
 */
export default function SelectionStepper({ application, job, compact = false, className = "", viewer = "student" }) {
  const { steps, tone } = selectionSteps(application || {}, job);
  const selected = tone === "selected";
  return (
    <div className={className}>
      {tone === "withdrawn" && (
        <p className="mb-3 flex items-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-600">
          <MinusCircle aria-hidden="true" size={14} /> {viewer === "admin" ? "The student withdrew" : "You withdrew"} this application, so the selection process has stopped.
        </p>
      )}
      <ol className="relative" aria-label="Selection progress">
        {steps.map((s, i) => {
          const isLast = i === steps.length - 1;
          const dot = selected && s.key === "offer" ? "bg-emerald-500 text-white ring-emerald-500" : DOT[s.state];
          const lineDone = s.state === "complete" || (selected && !isLast);
          return (
            <li key={s.key} className={`relative flex gap-3 ${compact ? "pb-3.5" : "pb-5"} last:pb-0`} aria-current={s.state === "current" || s.state === "stopped" ? "step" : undefined}>
              {!isLast && (
                <span aria-hidden="true" className={`absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5 rounded ${lineDone ? "bg-primary" : "bg-line"}`} />
              )}
              <span aria-hidden="true" className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ring-1 ring-inset ${dot}`}>
                {s.state === "complete" || (selected && s.key === "offer") ? (
                  <Check size={14} strokeWidth={3} />
                ) : s.state === "stopped" ? (
                  <X size={14} strokeWidth={3} />
                ) : (
                  i + 1
                )}
              </span>
              <div className="min-w-0 pt-0.5">
                <p
                  className={`text-sm font-semibold leading-5 ${
                    s.state === "stopped" ? "text-rose-700" : s.state === "muted" ? "text-ink-faint" : s.state === "upcoming" ? "text-ink-muted" : "text-ink"
                  }`}
                >
                  {s.label}
                  {s.state === "current" && !selected && <span className="ml-2 rounded-full bg-primary-50 px-2 py-px text-[11px] font-semibold text-primary-700 ring-1 ring-inset ring-primary-100">{viewer === "admin" ? "Current" : "You are here"}</span>}
                  {selected && s.key === "offer" && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-px text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">Selected</span>}
                </p>
                <p className={`text-xs ${s.state === "stopped" ? "text-rose-600" : "text-ink-subtle"}`}>
                  {s.state === "stopped" ? "Not selected at this step" : s.sublabel}
                  <span className="sr-only"> — {STATE_TEXT[s.state]}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
