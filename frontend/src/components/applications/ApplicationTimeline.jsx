import { Building2, UserRound } from "lucide-react";
import { APP_STATUS_STYLES } from "../../utils/statusStyles";
import { roundName, timelineActor } from "../../utils/applicationWorkflow";
import { formatDate } from "../../utils/format";

const VERB = {
  Saved: "Saved to tracker",
  Applied: "Applied",
  Shortlisted: "Shortlisted",
  Interview: "Moved to interview",
  Selected: "Selected for the role",
  Rejected: "Not selected",
  Withdrawn: "Withdrew the application",
};

/**
 * Full status timeline with "You" vs "Recruiter" attribution, round names and recruiter messages.
 * `viewer` = "student" (labels You / Recruiter) or "admin" (labels Student / You (recruiter)).
 */
export default function ApplicationTimeline({ application, job, viewer = "student" }) {
  const app = application || {};
  const rounds = (job || app.job || {}).rounds;
  const timeline = Array.isArray(app.timeline) && app.timeline.length ? app.timeline : [{ status: app.applicationStatus, at: app.createdAt || app.updatedAt }];
  const label = (actor) => (viewer === "admin" ? (actor === "recruiter" ? "Recruiter" : "Student") : actor === "recruiter" ? "Recruiter" : "You");

  return (
    <ol className="space-y-0" aria-label="Status timeline">
      {timeline.map((t, i) => {
        const s = APP_STATUS_STYLES[t.status] || APP_STATUS_STYLES.Saved;
        const actor = timelineActor(t);
        const rName = t.roundName || (t.status === "Interview" || (t.status === "Rejected" && Number.isInteger(t.round)) ? roundName(rounds, t.round) : "");
        const isRecruiter = actor === "recruiter";
        return (
          <li key={`${t.status}-${t.at}-${i}`} className="relative flex gap-3 pb-5 last:pb-0">
            {i < timeline.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-4 h-[calc(100%-0.5rem)] w-px bg-line-strong" />}
            <span aria-hidden="true" className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-[3px] ring-white ${s.dot}`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-px text-[11px] font-semibold ${
                    isRecruiter ? "bg-lavender-50 text-lavender-700 ring-1 ring-inset ring-lavender-200" : "bg-slate-100 text-ink-muted ring-1 ring-inset ring-line"
                  }`}
                >
                  {isRecruiter ? <Building2 aria-hidden="true" size={11} /> : <UserRound aria-hidden="true" size={11} />}
                  {label(actor)}
                </span>
                <p className="text-sm font-medium text-ink">
                  {VERB[t.status] || t.status}
                  {rName ? <span className="text-ink-muted"> · {rName}</span> : null}
                </p>
              </div>
              <p className="mt-0.5 text-xs text-ink-subtle">
                <time dateTime={t.at}>{formatDate(t.at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time>
              </p>
              {t.message && (
                <div className="mt-2 max-w-md rounded-2xl rounded-tl-sm border border-lavender-200 bg-lavender-50/70 px-3.5 py-2.5 text-sm leading-6 text-ink">
                  <p className="sr-only">Message from the {label(actor).toLowerCase()}:</p>
                  <p className="whitespace-pre-line break-words">{t.message}</p>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
