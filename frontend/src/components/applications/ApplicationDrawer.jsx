import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, History, ListChecks, Save, Send, Trash2, Undo2 } from "lucide-react";
import { ApplicationStatusBadge, SampleBadge } from "../Badges";
import CompanyLogo from "../CompanyLogo";
import DeadlinePill from "../DeadlinePill";
import Drawer from "../Drawer";
import ApplicationTimeline from "./ApplicationTimeline";
import NextStepsCard from "./NextStepsCard";
import SelectionStepper from "./SelectionStepper";
import { studentActions } from "../../utils/applicationWorkflow";
import { applicationSubject, formatDateTime } from "../../utils/format";
import { getNextSteps } from "../../utils/nextSteps";

function NotesEditor({ app, onSave }) {
  const [notes, setNotes] = useState(app.notes || "");
  const [saving, setSaving] = useState(false);
  const dirty = notes !== (app.notes || "");
  const { company } = applicationSubject(app);
  return (
    <div>
      <label htmlFor={`notes-${app._id}`} className="label">
        Notes
      </label>
      <textarea
        id={`notes-${app._id}`}
        aria-label={`Notes for ${company}`}
        rows={4}
        className="input min-h-[104px] resize-y leading-6"
        value={notes}
        placeholder="Contacts, dates, preparation reminders…"
        onChange={(e) => setNotes(e.target.value)}
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-xs text-ink-subtle">{dirty ? "Unsaved changes" : "Notes are private to you."}</p>
        <button
          type="button"
          className="btn-secondary btn-sm"
          disabled={!dirty || saving}
          onClick={async () => {
            setSaving(true);
            await onSave(notes);
            setSaving(false);
          }}
        >
          <Save aria-hidden="true" size={13} /> Save notes
        </button>
      </div>
    </div>
  );
}

/**
 * Student slide-over: status, next steps, selection progress, notes and the recruiter timeline.
 * Status only changes through actions — onAction(app, "apply" | "withdraw" | "remove").
 */
export default function ApplicationDrawer({ app, open, onClose, onAction, onSaveNotes, busy = false }) {
  if (!app) return null;
  const subject = applicationSubject(app);
  const job = subject.job;
  const acts = studentActions(app);
  const steps = getNextSteps(app, job);
  const showStepper = !!job && app.applicationStatus !== "Saved";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={`${subject.title} at ${subject.company}`}
      header={
        <div className="flex items-start gap-3.5 pr-2">
          <CompanyLogo name={subject.company} size="lg" />
          <div className="min-w-0">
            <p className="text-sm text-ink-subtle">{subject.company}</p>
            <p className="text-lg font-semibold leading-snug tracking-tight text-ink">{subject.title}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ApplicationStatusBadge status={app.applicationStatus} />
              {job && <DeadlinePill deadline={job.deadline} status={job.status} />}
              {(job?.isSample || subject.resource?.isSample) && <SampleBadge compact />}
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <div className="flex flex-wrap gap-2">
            {acts.canRemove && (
              <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => onAction(app, "remove")} disabled={busy}>
                <Trash2 aria-hidden="true" size={14} /> Remove from tracker
              </button>
            )}
            {acts.canWithdraw && (
              <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => onAction(app, "withdraw")} disabled={busy}>
                <Undo2 aria-hidden="true" size={14} /> Withdraw
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {job?._id && (
              <Link to={`/student/jobs/${job._id}`} className="btn-secondary btn-sm">
                View job <ExternalLink aria-hidden="true" size={13} />
              </Link>
            )}
            {acts.canApply && (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => onAction(app, "apply")}
                disabled={busy || !!acts.applyDisabledReason}
                aria-describedby={acts.applyDisabledReason ? `apply-reason-${app._id}` : undefined}
              >
                <Send aria-hidden="true" size={13} /> Apply now
              </button>
            )}
          </div>
          {acts.applyDisabledReason && (
            <p id={`apply-reason-${app._id}`} className="w-full text-right text-xs text-ink-subtle">
              {acts.applyDisabledReason}
            </p>
          )}
        </>
      }
    >
      <div className="space-y-7">
        <NextStepsCard
          steps={steps}
          headingLevel={3}
          busy={busy}
          onAction={(a) => onAction(app, a)}
          disabledActions={acts.applyDisabledReason ? { apply: acts.applyDisabledReason } : {}}
        />

        {showStepper && (
          <section aria-labelledby={`progress-${app._id}`}>
            <h3 id={`progress-${app._id}`} className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
              <ListChecks aria-hidden="true" size={15} className="text-ink-subtle" /> Selection progress
            </h3>
            <SelectionStepper application={app} job={job} compact />
          </section>
        )}

        {!subject.isJob && app.resource && (
          <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-ink-subtle ring-1 ring-inset ring-line">
            This entry was added from a placement prep resource before job tracking was introduced.
          </p>
        )}

        <NotesEditor key={app._id + (app.notes || "")} app={app} onSave={(notes) => onSaveNotes(app, notes)} />

        <section aria-labelledby={`timeline-${app._id}`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 id={`timeline-${app._id}`} className="flex items-center gap-2 text-sm font-semibold text-ink">
              <History aria-hidden="true" size={15} className="text-ink-subtle" /> Timeline
            </h3>
            <span className="text-xs text-ink-subtle">Last updated {formatDateTime(app.updatedAt)}</span>
          </div>
          <ApplicationTimeline application={app} job={job} />
        </section>
      </div>
    </Drawer>
  );
}
