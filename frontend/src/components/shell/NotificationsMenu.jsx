import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellOff, Building2, CalendarClock } from "lucide-react";
import CompanyLogo from "../CompanyLogo";
import DeadlinePill from "../DeadlinePill";
import { ApplicationStatusBadge } from "../Badges";
import { relativeTime } from "../../utils/dates";
import { STORAGE_KEYS, readJSON, writeJSON } from "../../utils/storage";

const ts = (iso) => {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/**
 * Header bell. Students see recruiter updates on their applications (GET /placement/updates, with an
 * unread marker driven by a localStorage "last seen" timestamp) and upcoming deadlines.
 * Other roles get a calm empty state.
 */
export default function NotificationsMenu({ role, deadlines = [], updates = [], loading = false }) {
  const [open, setOpen] = useState(false);
  const [lastSeen, setLastSeen] = useState(() => Number(readJSON(STORAGE_KEYS.updatesLastSeen, 0)) || 0);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const isStudent = role === "student";
  const ups = isStudent && Array.isArray(updates) ? updates : [];
  const dls = isStudent && Array.isArray(deadlines) ? deadlines : [];
  const unread = ups.filter((u) => ts(u.at) > lastSeen).length;
  const count = unread + dls.length;

  // Closing the panel marks every update it showed as seen
  const closePanel = () => {
    setOpen(false);
    const newest = ups.reduce((m, u) => Math.max(m, ts(u.at)), 0);
    if (newest > lastSeen) {
      setLastSeen(newest);
      writeJSON(STORAGE_KEYS.updatesLastSeen, newest);
    }
  };
  const closeRef = useRef(closePanel);
  useEffect(() => {
    closeRef.current = closePanel;
  });
  const close = () => closePanel();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) closeRef.current();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        closeRef.current();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const parts = [];
  if (unread) parts.push(`${unread} new update${unread === 1 ? "" : "s"}`);
  if (dls.length) parts.push(`${dls.length} upcoming deadline${dls.length === 1 ? "" : "s"}`);
  const empty = ups.length === 0 && dls.length === 0;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="btn-icon relative"
        aria-label={parts.length ? `Notifications (${parts.join(", ")})` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? closePanel() : setOpen(true))}
      >
        <Bell aria-hidden="true" size={19} />
        {count > 0 && (
          <span aria-hidden="true" className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
            {count}
          </span>
        )}
      </button>
      {open && (
        <div id={panelId} role="dialog" aria-label="Notifications" className="absolute right-0 z-30 mt-2 w-[min(380px,calc(100vw-24px))] animate-fade-up overflow-hidden rounded-xl border border-line bg-white shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Notifications</p>
            {unread > 0 && <span className="text-xs font-medium text-primary">{unread} new</span>}
          </div>
          {isStudent && loading && empty ? (
            <p className="px-4 py-6 text-center text-sm text-ink-subtle">Loading…</p>
          ) : empty ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-ink-subtle">
                <BellOff aria-hidden="true" size={18} />
              </span>
              <p className="text-sm font-semibold text-ink">You're all caught up</p>
              <p className="mt-1 text-xs text-ink-subtle">
                {isStudent ? "No recruiter updates and no open drives closing soon. Browse Jobs & Drives to find new ones." : "We'll let you know when something needs your attention."}
              </p>
            </div>
          ) : (
            <div className="scrollbar-thin max-h-[26rem] overflow-y-auto">
              {ups.length > 0 && (
                <>
                  <p className="bg-slate-50/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">Application updates</p>
                  <ul className="divide-y divide-line" aria-label="Application updates">
                    {ups.slice(0, 8).map((u, i) => {
                      const isNew = ts(u.at) > lastSeen;
                      return (
                        <li key={`${u.applicationId}-${u.at}-${i}`}>
                          <Link
                            to={u.job?._id ? `/student/jobs/${u.job._id}` : "/student/applications"}
                            onClick={close}
                            className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                          >
                            <CompanyLogo name={u.job?.company || "?"} size="sm" />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span className="block truncate text-sm font-semibold text-ink">{u.job?.company || "Application"}</span>
                                {isNew && (
                                  <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="New" role="img" />
                                )}
                              </span>
                              <span className="block truncate text-xs text-ink-subtle">{u.job?.title}</span>
                              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <ApplicationStatusBadge status={u.status} />
                                {u.roundName && <span className="chip">{u.roundName}</span>}
                              </span>
                              {u.message && <span className="mt-1.5 line-clamp-2 block text-xs leading-5 text-ink-muted">“{u.message}”</span>}
                              <span className="mt-1 flex items-center gap-1 text-[11px] text-ink-faint">
                                <Building2 aria-hidden="true" size={11} /> Recruiter · {relativeTime(u.at) || "recently"}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {dls.length > 0 && (
                <>
                  <p className="border-t border-line bg-slate-50/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">Upcoming deadlines</p>
                  <ul className="divide-y divide-line" aria-label="Upcoming deadlines">
                    {dls.map((job) => (
                      <li key={job._id}>
                        <Link
                          to={`/student/jobs/${job._id}`}
                          onClick={close}
                          className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                        >
                          <CompanyLogo name={job.company} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">{job.title}</span>
                            <span className="block truncate text-xs text-ink-subtle">{job.company}</span>
                            <span className="mt-1.5 flex flex-wrap gap-1.5">
                              <DeadlinePill deadline={job.deadline} status={job.status} />
                              {job.application && <ApplicationStatusBadge status={job.application.applicationStatus} />}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          {isStudent && (
            <div className="grid grid-cols-2 border-t border-line bg-slate-50/70 text-xs font-semibold text-primary">
              <Link to="/student/applications" onClick={close} className="flex items-center justify-center gap-1.5 px-4 py-2.5 hover:bg-slate-100">
                My applications
              </Link>
              <Link to="/student/jobs" onClick={close} className="flex items-center justify-center gap-1.5 border-l border-line px-4 py-2.5 hover:bg-slate-100">
                <CalendarClock aria-hidden="true" size={14} /> Jobs & drives
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
