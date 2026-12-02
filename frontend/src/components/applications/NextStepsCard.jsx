import { Link } from "react-router-dom";
import { ArrowRight, CircleAlert, Compass, Info, PartyPopper, Sparkles } from "lucide-react";

const TONES = {
  info: { wrap: "border-primary-200 bg-primary-50/60", icon: Compass, iconCls: "bg-primary text-white", title: "text-ink" },
  warning: { wrap: "border-amber-200 bg-amber-50", icon: CircleAlert, iconCls: "bg-amber-500 text-white", title: "text-amber-900" },
  success: { wrap: "border-emerald-200 bg-emerald-50/70", icon: PartyPopper, iconCls: "bg-emerald-600 text-white", title: "text-emerald-900" },
  danger: { wrap: "border-rose-200 bg-rose-50/60", icon: Sparkles, iconCls: "bg-rose-600 text-white", title: "text-rose-900" },
  neutral: { wrap: "border-line bg-slate-50", icon: Info, iconCls: "bg-slate-500 text-white", title: "text-ink" },
};

/**
 * Prominent "Next steps" card for a getNextSteps() result.
 * `onAction(action)` handles in-page actions ("apply" | "save" | "withdraw" | "remove");
 * `busy` disables them; `disabledActions` maps action → reason (shown as the button title).
 */
export default function NextStepsCard({ steps, onAction, busy = false, disabledActions = {}, className = "", headingLevel = 2 }) {
  if (!steps) return null;
  const t = TONES[steps.tone] || TONES.info;
  const Icon = t.icon;
  const H = `h${headingLevel}`;
  const actions = (steps.actions || []).filter((a) => a.to || (a.action && onAction));
  return (
    <section className={`rounded-card border p-4 sm:p-5 ${t.wrap} ${className}`} aria-label="Next steps">
      <div className="flex items-start gap-3.5">
        <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ${t.iconCls}`}>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">Next steps</p>
          <H className={`mt-0.5 text-[15px] font-semibold leading-snug ${t.title}`}>{steps.title}</H>
          <p className="mt-1 text-sm leading-6 text-ink-muted">{steps.description}</p>
          {actions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {actions.map((a, i) =>
                a.to ? (
                  <Link key={`${a.label}-${a.to}`} to={a.to} className={i === 0 && !actions.some((x) => x.action) ? "btn-primary btn-sm" : "btn-secondary btn-sm"}>
                    {a.label} <ArrowRight aria-hidden="true" size={13} />
                  </Link>
                ) : (
                  <button
                    key={`${a.label}-${a.action}`}
                    type="button"
                    className={a.action === "remove" || a.action === "withdraw" ? "btn-secondary btn-sm" : i === 0 ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                    onClick={() => onAction(a.action)}
                    disabled={busy || !!disabledActions[a.action]}
                    title={disabledActions[a.action] || undefined}
                  >
                    {a.label}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
