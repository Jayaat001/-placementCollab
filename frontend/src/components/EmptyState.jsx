import { Inbox } from "lucide-react";

export default function EmptyState({ icon: Icon = Inbox, title = "Nothing here yet", description, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-card border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center ${className}`}>
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-lavender text-lavender-700">
        <Icon aria-hidden="true" size={22} />
      </span>
      <p className="text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-ink-subtle">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
