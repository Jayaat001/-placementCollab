import { Inbox } from "lucide-react";

/** Friendly empty state with a small composed illustration around the icon. */
export default function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", description, action, className = "", compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-white/70 px-6 text-center ${compact ? "py-8" : "py-12"} ${className}`}
    >
      <div aria-hidden="true" className="relative mb-4 h-16 w-20">
        <span className="absolute left-0 top-3 h-11 w-11 -rotate-6 rounded-xl bg-lavender-100 ring-1 ring-inset ring-lavender-200" />
        <span className="absolute right-0 top-2 h-11 w-11 rotate-6 rounded-xl bg-primary-50 ring-1 ring-inset ring-primary-100" />
        <span className="absolute left-1/2 top-0 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-2xl bg-white text-primary shadow-card ring-1 ring-line">
          <Icon size={24} strokeWidth={1.75} />
        </span>
        <span className="absolute -right-1 top-0 h-2 w-2 rounded-full bg-lavender-300" />
        <span className="absolute -left-1 bottom-1 h-1.5 w-1.5 rounded-full bg-primary-200" />
      </div>
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm leading-6 text-ink-subtle">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
