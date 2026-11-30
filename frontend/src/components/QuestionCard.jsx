import { useId, useState } from "react";
import { Bookmark, BookmarkCheck, ChevronDown } from "lucide-react";
import { DifficultyBadge } from "./Badges";

/**
 * Expandable question card shared by DSA and Interview.
 * - `title`: the question text (also the expand toggle)
 * - `children`: the expanded body
 * - `actions`: extra controls (status select / complete button)
 */
export default function QuestionCard({
  title,
  difficulty,
  subtitle,
  tags = [],
  badges,
  bookmarked = false,
  onToggleBookmark,
  bookmarkBusy = false,
  actions,
  children,
  defaultExpanded = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const bodyId = useId();
  return (
    <article className="card overflow-hidden transition-shadow hover:shadow-card-hover">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {difficulty && <DifficultyBadge difficulty={difficulty} />}
            {badges}
            {subtitle && <span className="text-xs font-medium text-ink-subtle">{subtitle}</span>}
          </div>
          <h3 className="text-[15px] font-semibold leading-snug text-ink">
            <button
              type="button"
              className="group flex w-full items-start gap-2 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-expanded={expanded}
              aria-controls={bodyId}
              onClick={() => setExpanded((e) => !e)}
            >
              <span className="flex-1 group-hover:text-primary">{title}</span>
              <ChevronDown aria-hidden="true" size={18} className={`mt-0.5 shrink-0 text-ink-subtle transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
          </h3>
          {tags.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Tags">
              {tags.map((t) => (
                <li key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-ink-muted">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
          {onToggleBookmark && (
            <button
              type="button"
              className={`btn-icon ${bookmarked ? "text-primary" : ""}`}
              onClick={onToggleBookmark}
              disabled={bookmarkBusy}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? `Remove bookmark: ${title}` : `Bookmark: ${title}`}
              title={bookmarked ? "Bookmarked" : "Bookmark"}
            >
              {bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
            </button>
          )}
        </div>
      </div>
      <div id={bodyId} hidden={!expanded} className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 text-sm leading-relaxed text-ink-muted sm:px-5">
        {expanded && children}
      </div>
    </article>
  );
}
