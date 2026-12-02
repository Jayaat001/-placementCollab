import { useId, useState } from "react";
import { AlertCircle, History, Info, ListChecks, Send } from "lucide-react";
import Avatar from "../Avatar";
import { ApplicationStatusBadge } from "../Badges";
import CompanyLogo from "../CompanyLogo";
import DeadlinePill from "../DeadlinePill";
import Drawer from "../Drawer";
import Spinner from "../Spinner";
import { toast } from "../Toast";
import ApplicationTimeline from "../applications/ApplicationTimeline";
import SelectionStepper from "../applications/SelectionStepper";
import { updateAdminApplication } from "../../services/adminService";
import { buildRecruiterUpdate, recruiterTransitions, roundName } from "../../utils/applicationWorkflow";
import { formatDate } from "../../utils/format";

const MAX_MESSAGE = 500;

const HINTS = {
  Shortlisted: "The student is told to prepare for the first round.",
  Interview: "Pick the round the student is moving to.",
  Selected: "The student sees a congratulations card with sample offer steps.",
  Rejected: "The student sees an encouraging message and other open roles.",
  Applied: "Undo a shortlist made by mistake.",
};

function StatusForm({ application, onSaved }) {
  const job = application.job || {};
  const rounds = Array.isArray(job.rounds) ? job.rounds : [];
  const options = recruiterTransitions(application, job);
  // Nothing is preselected so a status change is always a deliberate choice
  const [status, setStatus] = useState("");
  const firstRound = (s) => options.find((o) => o.status === s)?.rounds?.[0];
  const [round, setRound] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const groupId = useId();
  const roundId = useId();
  const msgId = useId();
  const selected = options.find((o) => o.status === status);

  if (options.length === 0) {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-ink-subtle ring-1 ring-inset ring-line">
        <Info aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
        {application.applicationStatus === "Withdrawn"
          ? "The student withdrew this application, so its status can't be changed."
          : application.applicationStatus === "Saved"
            ? "The student hasn't applied yet."
            : "There are no further status changes available for this application."}
      </p>
    );
  }

  const pick = (s) => {
    setStatus(s);
    setErrors({});
    if (s === "Interview") setRound(String(firstRound("Interview") ?? ""));
    else setRound("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const { body, errors: errs } = buildRecruiterUpdate(application, { status, round, message }, job);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const updated = await updateAdminApplication(application._id, body);
      const label = body.applicationStatus === "Interview" ? `Interview · ${roundName(rounds, body.round) || `Round ${body.round + 1}`}` : body.applicationStatus;
      toast.success(`${application.user?.name || "Student"} moved to ${label}`);
      onSaved(updated && typeof updated === "object" && updated._id ? updated : { ...application, applicationStatus: body.applicationStatus, currentRound: body.round ?? application.currentRound });
    } catch (err) {
      if (err.errors && typeof err.errors === "object") setErrors(err.errors);
      toast.error(err.message || "Couldn't update the status");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label="Update application status">
      <fieldset>
        <legend id={groupId} className="label">
          New status
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((o) => {
            const active = o.status === status;
            return (
              <label
                key={o.status}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-primary ${
                  active ? "border-primary bg-primary-50/60" : "border-line hover:border-line-strong hover:bg-slate-50"
                }`}
              >
                <input type="radio" name="status" value={o.status} checked={active} onChange={() => pick(o.status)} className="mt-1 h-4 w-4 border-slate-300 text-primary focus:ring-primary" />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                    {o.label}
                    {o.correction && <span className="rounded bg-amber-50 px-1.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">Correction</span>}
                  </span>
                  <span className="mt-1 block">
                    <ApplicationStatusBadge status={o.status} />
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {selected && HINTS[selected.status] && !selected.correction && <p className="mt-2 text-xs text-ink-subtle">{HINTS[selected.status]}</p>}
        {errors.status && (
          <p className="field-error">
            <AlertCircle aria-hidden="true" size={13} /> {errors.status}
          </p>
        )}
        {errors.applicationStatus && (
          <p className="field-error">
            <AlertCircle aria-hidden="true" size={13} /> {errors.applicationStatus}
          </p>
        )}
      </fieldset>

      {status === "Interview" && (
        <div>
          <label htmlFor={roundId} className="label">
            Interview round
            <span className="text-red-600" aria-hidden="true">
              {" "}
              *
            </span>
          </label>
          <select
            id={roundId}
            className={`input pr-8 ${errors.round ? "input-error" : ""}`}
            value={round}
            onChange={(e) => setRound(e.target.value)}
            required
            aria-invalid={errors.round ? true : undefined}
            aria-describedby={errors.round ? `${roundId}-error` : undefined}
          >
            <option value="">Choose a round…</option>
            {(selected?.rounds || []).map((i) => (
              <option key={i} value={String(i)}>
                Round {i + 1}: {rounds[i]}
              </option>
            ))}
          </select>
          {errors.round && (
            <p id={`${roundId}-error`} className="field-error">
              <AlertCircle aria-hidden="true" size={13} /> {errors.round}
            </p>
          )}
        </div>
      )}

      <div>
        <label htmlFor={msgId} className="label">
          Message to the student <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id={msgId}
          rows={3}
          maxLength={MAX_MESSAGE}
          className={`input min-h-[88px] resize-y leading-6 ${errors.message ? "input-error" : ""}`}
          placeholder="e.g. Shortlisted for the online assessment on 8 Dec — check your email for the link (sample)"
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
          aria-describedby={`${msgId}-count`}
          aria-invalid={errors.message ? true : undefined}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {errors.message ? (
            <p className="field-error mt-0">
              <AlertCircle aria-hidden="true" size={13} /> {errors.message}
            </p>
          ) : (
            <span className="text-xs text-ink-subtle">Shown in the student's timeline and notifications.</span>
          )}
          <span id={`${msgId}-count`} className={`text-xs tabular-nums ${message.length >= MAX_MESSAGE ? "font-semibold text-amber-700" : "text-ink-subtle"}`}>
            {message.length}/{MAX_MESSAGE}
          </span>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving || !status}>
          {saving ? <Spinner size={15} label="Saving" className="[&_svg]:text-white" /> : <Send aria-hidden="true" size={15} />}
          Update status
        </button>
      </div>
    </form>
  );
}

/** Recruiter drawer: student + job summary, current progress, valid next statuses only, timeline. */
export default function ApplicationStatusDrawer({ application, open, onClose, onUpdated }) {
  if (!application) return null;
  const job = application.job || {};
  const user = application.user || {};
  const roundLabel = application.applicationStatus === "Interview" || application.applicationStatus === "Rejected" ? roundName(job.rounds, application.currentRound) : "";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={`Update status: ${user.name || "Student"} — ${job.title || "Job"}`}
      header={
        <div className="space-y-3 pr-2">
          <p className="text-[17px] font-semibold text-ink">Update application status</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-slate-50/70 px-3 py-2">
              <Avatar user={user} size={34} ring={false} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{user.name || "Deleted user"}</p>
                <p className="truncate text-xs text-ink-subtle">{user.email}</p>
              </div>
            </div>
            <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-slate-50/70 px-3 py-2">
              <CompanyLogo name={job.company || "?"} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{job.title || "Removed job"}</p>
                <p className="truncate text-xs text-ink-subtle">{job.company}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <ApplicationStatusBadge status={application.applicationStatus} />
            {roundLabel && <span className="chip">{roundLabel}</span>}
            {job.deadline && <DeadlinePill deadline={job.deadline} status={job.status} />}
            {application.appliedAt && <span className="text-xs text-ink-subtle">Applied {formatDate(application.appliedAt)}</span>}
          </div>
        </div>
      }
    >
      <div className="space-y-7">
        <StatusForm key={`${application._id}-${application.applicationStatus}-${application.currentRound}`} application={application} onSaved={onUpdated} />

        <section aria-labelledby={`admin-progress-${application._id}`}>
          <h3 id={`admin-progress-${application._id}`} className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <ListChecks aria-hidden="true" size={15} className="text-ink-subtle" /> Current progress
          </h3>
          <SelectionStepper application={application} job={job} compact viewer="admin" />
        </section>

        <section aria-labelledby={`admin-timeline-${application._id}`}>
          <h3 id={`admin-timeline-${application._id}`} className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <History aria-hidden="true" size={15} className="text-ink-subtle" /> Timeline
          </h3>
          <ApplicationTimeline application={application} job={job} viewer="admin" />
        </section>
      </div>
    </Drawer>
  );
}
