import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck, Building2, IndianRupee, MapPin, Sparkles, Users } from "lucide-react";
import CompanyLogo from "../CompanyLogo";
import DeadlinePill from "../DeadlinePill";
import { ApplicationStatusBadge, JobTypeBadge, SampleBadge } from "../Badges";

/** Job listing card used on the board, dashboards and "similar opportunities". */
/** `hint` is an optional one-line "next step" shown to students. */
export default function JobCard({ job, basePath, onToggleBookmark, bookmarkBusy = false, compact = false, hint = "" }) {
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const shown = skills.slice(0, compact ? 3 : 4);
  const closed = job.status === "closed";
  return (
    <article className={`card-interactive group relative flex h-full flex-col p-5 ${closed ? "bg-slate-50/60" : ""}`} aria-label={`${job.title} at ${job.company}`}>
      <div className="flex items-start gap-3.5">
        <CompanyLogo name={job.company} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-snug text-ink">
            <Link
              to={`${basePath}/${job._id}`}
              className="rounded after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary group-hover:text-primary"
            >
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-ink-subtle">
            <Building2 aria-hidden="true" size={13} className="shrink-0" />
            {job.company}
          </p>
        </div>
        {onToggleBookmark && (
          <button
            type="button"
            className={`btn-icon relative z-10 -mr-1.5 -mt-1.5 ${job.bookmarked ? "text-primary hover:text-primary-700" : ""}`}
            onClick={() => onToggleBookmark(job)}
            disabled={bookmarkBusy}
            aria-pressed={!!job.bookmarked}
            aria-label={job.bookmarked ? `Remove bookmark: ${job.title} at ${job.company}` : `Bookmark: ${job.title} at ${job.company}`}
            title={job.bookmarked ? "Saved" : "Save for later"}
          >
            {job.bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" size={13} className="text-ink-faint" />
          {job.location || "Location TBA"}
          {job.workMode && job.workMode !== job.location ? <span className="text-ink-faint">· {job.workMode}</span> : null}
        </span>
        {job.ctc && (
          <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-ink">
            <IndianRupee aria-hidden="true" size={13} className="text-ink-faint" />
            {String(job.ctc).replace(/^₹\s?/, "")}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <JobTypeBadge type={job.type} />
        {job.isSample && <SampleBadge compact />}
        {job.application && <ApplicationStatusBadge status={job.application.applicationStatus} prefix="Tracked" />}
      </div>

      {hint && (
        <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-5 text-ink-muted">
          <Sparkles aria-hidden="true" size={12} className="mt-1 shrink-0 text-primary" />
          <span className="line-clamp-1" title={hint}>
            <span className="sr-only">Next step: </span>
            {hint}
          </span>
        </p>
      )}

      {!compact && shown.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Key skills">
          {shown.map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
          {skills.length > shown.length && <li className="chip bg-transparent text-ink-faint">+{skills.length - shown.length}</li>}
        </ul>
      )}

      <div className="mt-auto pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
        <DeadlinePill deadline={job.deadline} status={job.status} />
        {typeof job.applicantCount === "number" && (
          <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
            <Users aria-hidden="true" size={13} />
            <span className="tabular-nums">{job.applicantCount}</span> applicant{job.applicantCount === 1 ? "" : "s"}
          </span>
        )}
      </div>
      </div>
    </article>
  );
}
